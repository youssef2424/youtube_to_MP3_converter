from flask import Flask, render_template, request, send_from_directory, redirect, url_for, flash, jsonify, request as flask_request
import os
import yt_dlp
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.secret_key = 'supersecretkey'
DOWNLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'downloads')
os.makedirs(DOWNLOAD_FOLDER, exist_ok=True)

@app.route('/', methods=['GET', 'POST'])
def index():
    if request.method == 'POST':
        url = request.form.get('url')
        quality = request.form.get('quality', '192')
        if not url:
            flash('Please enter a YouTube URL.', 'danger')
            return redirect(url_for('index'))
        try:
            ydl_opts = {
                'format': 'bestaudio/best',
                'outtmpl': os.path.join(DOWNLOAD_FOLDER, '%(title)s.%(ext)s'),
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': quality,
                }],
                'quiet': True,
            }
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info_dict = ydl.extract_info(url, download=True)
                title = info_dict.get('title', None)
                filename = f"{title}.mp3"
            flash('Download complete! Click the link below to get your MP3.', 'success')
            return render_template('index.html', filename=filename)
        except Exception as e:
            flash(f'Error: {e}', 'danger')
            return redirect(url_for('index'))
    return render_template('index.html')

@app.route('/video_info', methods=['POST'])
def video_info():
    data = flask_request.get_json()
    url = data.get('url')
    if not url:
        return jsonify({'error': 'No URL provided'}), 400
    try:
        ydl_opts = {
            'quiet': True,
            'skip_download': True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            title = info.get('title', '')
            thumbnail = info.get('thumbnail', '')
            channel = info.get('uploader', '')
            formats = info.get('formats', [])
            # Gather audio qualities and file sizes
            qualities = []
            for f in formats:
                if f.get('vcodec') == 'none' and f.get('abr'):
                    qualities.append({
                        'abr': str(int(f.get('abr'))),
                        'filesize': f.get('filesize') or f.get('filesize_approx') or 0
                    })
            # Remove duplicates, keep largest size for each quality
            qualities_dict = {}
            for q in qualities:
                abr = q['abr']
                if abr not in qualities_dict or q['filesize'] > qualities_dict[abr]['filesize']:
                    qualities_dict[abr] = q
            qualities_list = sorted(qualities_dict.values(), key=lambda x: int(x['abr']))
        return jsonify({
            'title': title,
            'thumbnail': thumbnail,
            'channel': channel,
            'qualities': qualities_list,
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/download', methods=['POST'])
def download_audio():
    data = flask_request.get_json()
    url = data.get('url')
    quality = data.get('quality', '192')
    if not url:
        return jsonify({'error': 'No URL provided'}), 400
    try:
        ydl_opts = {
            'format': f'bestaudio[abr={quality}]',
            'outtmpl': os.path.join(DOWNLOAD_FOLDER, '%(title)s.%(ext)s'),
            'postprocessors': [{
                'key': 'FFmpegExtractAudio',
                'preferredcodec': 'mp3',
                'preferredquality': quality,
            }],
            'quiet': True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info_dict = ydl.extract_info(url, download=True)
            title = info_dict.get('title', None)
            filename = f"{title}.mp3"
        return jsonify({'filename': filename})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/downloads/<filename>')
def download_file(filename):
    return send_from_directory(DOWNLOAD_FOLDER, filename, as_attachment=True)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

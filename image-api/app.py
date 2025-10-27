import os
from datetime import datetime

from flask import Flask, jsonify, request, send_from_directory
from pymongo import MongoClient
from werkzeug.utils import secure_filename


def create_app():
    app = Flask(__name__)

    upload_folder = os.environ.get('UPLOAD_FOLDER', '/app/uploads')
    os.makedirs(upload_folder, exist_ok=True)
    app.config['UPLOAD_FOLDER'] = upload_folder

    mongo_uri = os.environ.get('MONGO_URI', 'mongodb://localhost:27017')
    mongo_db = os.environ.get('MONGO_DB', 'image_manager')
    mongo_collection = os.environ.get('MONGO_COLLECTION', 'images')

    client = MongoClient(mongo_uri)
    collection = client[mongo_db][mongo_collection]

    @app.route('/upload', methods=['POST'])
    def upload_image():
        if 'image' not in request.files:
            return jsonify({'error': 'No file part in request.'}), 400

        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'Empty filename provided.'}), 400

        filename = secure_filename(file.filename)
        if not filename:
            return jsonify({'error': 'Invalid filename after sanitization.'}), 400

        save_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(save_path)

        metadata = {
            'filename': filename,
            'path': f'/uploads/{filename}',
            'uploaded_at': datetime.utcnow(),
        }
        collection.insert_one(metadata.copy())

        response_payload = {
            'filename': metadata['filename'],
            'path': metadata['path'],
            'uploadedAt': metadata['uploaded_at'].isoformat() + 'Z',
        }
        return jsonify(response_payload), 201

    @app.route('/images', methods=['GET'])
    def list_images():
        results = []
        for doc in collection.find().sort('uploaded_at', -1):
            results.append(
                {
                    'filename': doc.get('filename'),
                    'path': doc.get('path', f"/uploads/{doc.get('filename')}"),
                    'uploadedAt': doc.get('uploaded_at', datetime.utcnow()).isoformat() + 'Z',
                }
            )
        return jsonify(results), 200

    @app.route('/uploads/<path:filename>', methods=['GET'])
    def serve_upload(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    @app.route('/healthz', methods=['GET'])
    def health_check():
        return jsonify({'status': 'ok'}), 200

    return app


app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)

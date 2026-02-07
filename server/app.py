from flask import Flask, request, jsonify
import random
import io

app = Flask(__name__)

EMOTIONS = ['Happy', 'Sad', 'Angry', 'Surprised', 'Neutral']


@app.route('/predict', methods=['POST'])
def predict():
    # Accepts form-data with `photo` file field.
    if 'photo' not in request.files:
        return jsonify({'error': 'no photo provided'}), 400
    file = request.files['photo']
    data = file.read()  # bytes (we won't run real model here)

    # Mock prediction: random probabilities that sum to 1
    scores = [random.random() for _ in EMOTIONS]
    s = sum(scores)
    probs = [v / s for v in scores]
    best_idx = max(range(len(probs)), key=lambda i: probs[i])
    result = {
        'label': EMOTIONS[best_idx],
        'probabilities': {EMOTIONS[i]: probs[i] for i in range(len(EMOTIONS))}
    }
    return jsonify(result)


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

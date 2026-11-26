from PIL import Image
from ai_engine.sketch_processor import PROCESSING_METHODS, process_sketch


def test_all_processing_methods():
    sample = Image.new("RGB", (128, 128), color=(180, 210, 175))
    for method in PROCESSING_METHODS:
        out = process_sketch(sample, method, threshold1=40, threshold2=120)
        assert out.size == (128, 128)
        assert out.mode == "RGB"

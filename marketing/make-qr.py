"""Make the QR code files for the Jules Loden print poster.

Output:
  marketing/qr.svg   vector QR code for the A4 poster (black on transparent, 4-module quiet zone)
  marketing/qr.png   raster QR code (888 x 888 px) for the shop ad and other digital use

Run:  python marketing/make-qr.py
Needs: pip install qrcode pillow
"""
import os

import qrcode
import qrcode.image.svg

URL = "https://jules-loden.vercel.app"
HERE = os.path.dirname(os.path.abspath(__file__))

qr = qrcode.QRCode(
    version=None,
    error_correction=qrcode.constants.ERROR_CORRECT_Q,
    box_size=24,
    border=4,
)
qr.add_data(URL)
qr.make(fit=True)

png = qr.make_image(fill_color="#000000", back_color="#ffffff").convert("RGB")
png.save(os.path.join(HERE, "qr.png"))

svg = qr.make_image(
    image_factory=qrcode.image.svg.SvgPathImage,
    fill_color="#000000",
    back_color="#ffffff",
).to_string()
with open(os.path.join(HERE, "qr.svg"), "wb") as f:
    f.write(svg)

print("URL:", URL)
print("modules:", qr.modules_count)
print("qr.png:", png.size)
print("qr.svg: written")

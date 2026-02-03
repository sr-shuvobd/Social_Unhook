
import os
import zlib
import struct

def make_png(width, height, color_rgb):
    # Simple PNG generator without dependencies
    # Header
    header = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    ihdr_data = struct.pack('!IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    ihdr = struct.pack('!I', len(ihdr_data)) + b'IHDR' + ihdr_data + struct.pack('!I', ihdr_crc)
    
    # IDAT chunk
    # RGB data: 3 bytes per pixel
    row_data = b'\x00' + struct.pack('BBB', *color_rgb) * width
    raw_data = row_data * height
    compressed_data = zlib.compress(raw_data)
    idat_crc = zlib.crc32(b'IDAT' + compressed_data)
    idat = struct.pack('!I', len(compressed_data)) + b'IDAT' + compressed_data + struct.pack('!I', idat_crc)
    
    # IEND chunk
    iend_data = b''
    iend_crc = zlib.crc32(b'IEND' + iend_data)
    iend = struct.pack('!I', len(iend_data)) + b'IEND' + iend_data + struct.pack('!I', iend_crc)
    
    return header + ihdr + idat + iend

icons_dir = "/home/srs/MY  ALL Project/srsextension/icons"
if not os.path.exists(icons_dir):
    os.makedirs(icons_dir)

# Color: #4CAF50 (Green) -> (76, 175, 80)
color = (76, 175, 80)

for size in [16, 48, 128]:
    data = make_png(size, size, color)
    with open(os.path.join(icons_dir, f"icon{size}.png"), "wb") as f:
        f.write(data)
    print(f"Generated icon{size}.png")

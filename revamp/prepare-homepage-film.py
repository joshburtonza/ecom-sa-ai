"""Create a lightweight web copy; leave the edited master and audio unchanged."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EDIT = Path('C:/Users/User/esa-ads-remotion-import/ads-remotion/out/dji-night-20261031')
MASTER = EDIT/'exports/06-build-something-worth-buying-v2.mp4'
PICTURE = EDIT/'edits/06-build-something-worth-buying-v2/picture.mp4'
FF = 'C:/Users/User/AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe'
PROBE = 'C:/Users/User/AppData/Local/Microsoft/WinGet/Links/ffprobe.exe'
VIDEO = ROOT/'public/esa/media/esa-build-something-worth-buying-20261031.mp4'
POSTER = ROOT/'public/esa/chrome/esa-night-drive-poster.webp'


def run(args):
    return subprocess.run(list(map(str,args)),check=True,capture_output=True)


run([FF,'-hide_banner','-nostdin','-y','-i',MASTER,'-map','0:v:0','-map','0:a:0',
     '-vf','scale=1280:720:flags=lanczos','-c:v','h264_nvenc','-preset','p6',
     '-tune','hq','-rc','vbr','-b:v','1400k','-maxrate','1800k','-bufsize','3600k',
     '-spatial-aq','1','-temporal-aq','1','-pix_fmt','yuv420p','-c:a','copy',
     '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
     '-movflags','+faststart',VIDEO])
run([FF,'-hide_banner','-nostdin','-y','-ss','17','-i',PICTURE,'-frames:v','1',
     '-vf','scale=1280:720:flags=lanczos','-c:v','libwebp','-quality','88',POSTER])
assert VIDEO.stat().st_size < 25*1024*1024, 'Web asset exceeds static-hosting limit'
info=json.loads(run([PROBE,'-v','error','-show_streams','-show_format','-of','json',VIDEO]).stdout)
stream=next(s for s in info['streams'] if s['codec_type']=='video')
assert (stream['width'],stream['height'])==(1280,720)
assert abs(float(info['format']['duration'])-100.567)<.1
hashes=[run([FF,'-v','error','-i',file,'-map','0:a:0','-c:a','copy','-f','hash','-hash','sha256','-']).stdout for file in [MASTER,VIDEO]]
assert hashes[0]==hashes[1], 'Web copy changed the approved voice/music mix'
print(json.dumps({'video':str(VIDEO),'bytes':VIDEO.stat().st_size,'duration':info['format']['duration'],
                  'audio_identical_to_edited_master':True,'poster':str(POSTER)}))

from pathlib import Path
import os, json, sys
from pdf2image import convert_from_path,pdfinfo_from_path
from PIL import Image,ImageDraw,ImageFont
root=Path('D:/AI/earlybird-travel-crm/output/user-guide-review/rendered')
poppler=r'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\native\poppler\Library\bin'
summary=[]
for pdf in sorted(root.glob('*.pdf')):
 if len(sys.argv)>1 and pdf.stem not in sys.argv[1:]:continue
 out=root/pdf.stem;out.mkdir(exist_ok=True)
 count=pdfinfo_from_path(str(pdf),poppler_path=poppler)['Pages']
 for i in range(1,count+1):
  convert_from_path(str(pdf),dpi=120,first_page=i,last_page=i,fmt='png',output_folder=str(out),output_file='page-'+str(i),single_file=True,poppler_path=poppler)
 summary.append({'guide':pdf.stem,'pages':count})
 print(pdf.stem,count,flush=True)
 # Contact sheets are for pagination review; individual PNGs are retained for full size review.
 files=sorted(out.glob('*.png'),key=lambda p:int(p.stem.split('-')[-1]))
 for start in range(0,len(files),6):
  sheet=Image.new('RGB',(1500,1460),'#ccd5dd');draw=ImageDraw.Draw(sheet)
  for j,file in enumerate(files[start:start+6]):
   im=Image.open(file);im.thumbnail((480,680));x=10+(j%3)*500;y=28+(j//3)*725;sheet.paste(im,(x,y));draw.text((x,y-20),file.stem,fill='black')
  sheet.save(root/(pdf.stem+'-contact-'+str(start//6+1)+'.png'))
(root/'raster-summary.json').write_text(json.dumps(summary,indent=2))

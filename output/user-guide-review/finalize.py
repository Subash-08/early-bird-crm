from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from lxml import etree
import json,re
root=Path('D:/AI/earlybird-travel-crm');out=root/'docs/user-guides'
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
results=[]
for p in sorted(out.glob('*.docx')):
 with ZipFile(p) as z:
  assert z.testzip() is None
  xml=etree.fromstring(z.read('word/document.xml'))
  bookmarks=set(xml.xpath('//w:bookmarkStart/@w:name',namespaces=ns))
  anchors=xml.xpath('//w:hyperlink/@w:anchor',namespaces=ns)
  assert all(a in bookmarks for a in anchors),(p.name,'broken contents link')
  titles=xml.xpath('//w:p[w:pPr/w:pStyle[@w:val="Title"]]',namespaces=ns)
  assert len(titles)==1
  results.append({'file':p.name,'contents_links':len(anchors),'bytes':p.stat().st_size})
for p in out.glob('*.html'):
 for target in re.findall(r'(?:src|href)="([^"]+)"',p.read_text(encoding='utf-8')):
  if not target.startswith(('http','#')):assert(p.parent/target).exists(),(p.name,target)
readme='''EARLYBIRD CRM USER GUIDES

Open 01-start-here.docx first. Then read your role guide.

01-start-here.docx                 Application purpose, pages, roles and the full journey
02-owner-guide.docx                Owner daily work and agency controls
03-sales-guide.docx                Sales daily work and required Owner reviews
04-optional-operations-guide.docx   Optional Operations access and daily work
05-common-situations.docx          Changes, payments, refunds and troubleshooting
06-workflow-charts.docx            Eight visual workflow charts
07-verification-record.docx        Evidence, known limits and remaining checks

The Word guides are editable. Their contents entries link to the headings.
The docs/user-guides folder also contains browser copies, an index page,
Markdown sources, chart images and the screen option inventory for maintenance.

Review used current code and separate fictional browser sessions.
60 selected workflow tests passed in 10 suites.
No live database, application feature code or deployment was changed.
The verification record lists observed application gaps and checks still needed.
'''
(out/'README.txt').write_text(readme,encoding='utf-8')
with ZipFile(out/'EarlyBird-CRM-Word-Guides.zip','w',ZIP_DEFLATED) as z:
 for p in sorted(out.glob('*.docx')):z.write(p,p.name)
 z.write(out/'README.txt','README.txt')
(root/'output/user-guide-review/document-checks.json').write_text(json.dumps({'documents':results,'html_links':'all local targets exist','contents_links':'all anchors resolve','tests':'60 passed in 10 suites','visual_review':'Word exported to PDF and every guide page inspected'},indent=2),encoding='utf-8')
context=root/'CONTEXT.md';note='''

Documentation only update

Role based Word user guides now live in docs/user-guides with an application guide, Owner, Sales, optional Operations, common situations, eight workflow charts and a separate verification record. Browser and Markdown copies and a Word-only ZIP are included. Review used current code plus 103 screen records in isolated fictional Owner/Sales/Operations sessions, desktop and phone navigation. Selected workflow regression checks passed 60 tests across 10 suites. No application feature code, live database, seed or deployment was changed. The verification record distinguishes screen/code checks from remaining manual and production verification. It records the matrix expected-adult caption mismatch, duplicate booking back controls, stale coordinator wording, legacy report status choices, deferred Operations capability UI, and the renamed print-copy control not integrated with current scoped customer pages. Do not treat those observations as fixes or a production sign off.
'''
text=context.read_text(encoding='utf-8')
if 'Role based Word user guides now live' not in text:context.write_text(text+note,encoding='utf-8')
scratch=root/'docs/code-workflow-map.tmp.txt'
if scratch.exists():scratch.unlink()
print(json.dumps({'guides':len(results),'zip':str(out/'EarlyBird-CRM-Word-Guides.zip'),'zip_bytes':(out/'EarlyBird-CRM-Word-Guides.zip').stat().st_size,'links':'passed'}))

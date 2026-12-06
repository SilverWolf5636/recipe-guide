# Builds web/ (the publish folder) and recipe_guide_combined.html from source/src.html + recipes.txt
import shutil
from pathlib import Path
root=Path(__file__).parent
rec=(root/'recipes.txt').read_text().strip()
assert '`' not in rec and '${' not in rec
html=(root/'source/src.html').read_text().replace('/*RECIPES*/``','`'+rec+'`')
web=root/'web'; web.mkdir(exist_ok=True)
(web/'index.html').write_text(html)
shutil.copytree(root/'source/pwa', web, dirs_exist_ok=True)
(root/'recipe_guide_combined.html').write_text(html)
print('built', len(rec.splitlines()), 'recipes,', len(html)//1024, 'KB')

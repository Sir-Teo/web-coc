#!/usr/bin/env python3
"""Build lazy-loadable native building timelines for the expanded village."""
import argparse,importlib.util,json
from native_art.bundle import ROOT,digest
from native_art.source_csv import records,decoded_rows,inherited_levels
from native_art.scene_graph import crop_textures,graph_for
from native_art.village_source import VillageSource
from zipfile import ZipFile
from native_art.sc6 import require
from PIL import Image

def module(name,file):
 spec=importlib.util.spec_from_file_location(name,ROOT/'scripts'/file);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
data=module('data','import-native-progression.py')
KINDS=['townhall','goldmine','collector','goldstorage','elixirstorage','barracks','laboratory','spellfactory','herohall','blacksmith','builder','camp','airdefense','bomb','giantbomb','airbomb','springtrap','wall']
KINDS += list(data.EXTRA) + ['tornadotrap','gigabomb']
FIELDS=['ExportName','ExportNameBase','ExportNameConstruction','ExportNameBuildAnim','ExportNameDamaged','ExportNameBroken','ExportNameTriggered','AlternateExportName']
SPELL_TOWER={'rage':'SpellTowerRage','poison':'SpellTowerPoison','invisibility':'SpellTowerInvisibility','earthquake':'SpellTowerEarthquake'}
# Battle-mode bodies with multi-megatexel timelines ship as separate per-level packs, loaded only when shown.
VARIANTS={'AlternateExportName':'alternate','Tier':'tiers'}

def variant(field):
 return next((name for prefix,name in VARIANTS.items() if field.startswith(prefix)),None)

def extra_refs(kind,row,tables):
 """Body timelines declared outside the building row: Town Hall weapon levels (Weapon1..N), Spell Tower weapon
 modes (Mode:<mode>) and special-ability tier overrides (Tier<n>). Revenge Tower tier transformation clips and its
 33-second inactive idle are not shipped (several megatexels each); tier changes switch bodies directly."""
 if kind=='wall':
  for suffix in ('_1','_2','_3'):
   yield 'ExportName'+suffix,row['ExportName']+suffix
  if int(row['BuildingLevel'])>=9:
   for suffix in ('_corner','_corner_1','_corner_2','_corner_3'):
    yield 'ExportName'+suffix,row['ExportName']+suffix
 if row.get('Weapon'):
  for i,w in enumerate(inherited_levels(tables['weapons'][row['Weapon']])):yield f'Weapon{i+1}',w['ExportName']
 if kind=='spelltower':
  level=int(row['BuildingLevel'])
  for mode,weapon in SPELL_TOWER.items():
   rows=inherited_levels(tables['weapons'][weapon])
   if level<=len(rows):yield f'Mode:{mode}',rows[level-1]['ExportName']
 if row.get('SpecialAbilities'):
  for tier,(ability,level) in enumerate(zip(row['SpecialAbilities'].split(';'),row['SpecialAbilitiesLevel'].split(';')),1):
   a=inherited_levels(tables['special_abilities'][ability])[int(level)-1]
   if a.get('OverrideExportName'):yield f'Tier{tier}',a['OverrideExportName']

def build(source,groups,prefix,check):
 scenes={}
 # The expanded Town Hall pack uses sorted scenes; older packs retain source field order.
 ordered=sorted(groups.items()) if prefix.endswith('/townhall') else groups.items()
 for path,exports in ordered:
  sceneId=path.split('/')[-1].removesuffix('.sc');graph=graph_for(source.scene(path),sorted(exports));used={t for commands in graph['shapes'].values() for t,_ in commands}
  decoded={t:source.texture(path,t) for t in used}
  images,_,runtime=crop_textures(graph,decoded,f'{prefix}/{sceneId}')
  # New sheets can reuse an archived texture number for different pixels.
  # Share identical crops across families without overwriting a legacy alias.
  for texture in runtime['textures'].values():
   image=images[texture['path']]
   version=digest(image.tobytes())
   texture['path']=f'assets/village-native/pages/{image.width}x{image.height}-{version}.png'
   target_file=ROOT/'public'/texture['path']
   if check or target_file.exists():
    with Image.open(target_file) as old:
     require(old.mode==image.mode and old.size==image.size and digest(old.tobytes())==version,
             f"Texture differs: {texture['path']}")
   else:
    target_file.parent.mkdir(parents=True,exist_ok=True)
    image.save(target_file)
  scenes[sceneId]=runtime
 return scenes

def emit(result,relative,check):
 graph_file=ROOT/'public'/relative;serialized=json.dumps(result,separators=(',',':'))+'\n'
 if check:require(graph_file.read_text()==serialized,f'Native graph differs: {relative}')
 else:graph_file.parent.mkdir(parents=True,exist_ok=True);graph_file.write_text(serialized)
 return digest(serialized.encode())

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('apk');p.add_argument('--check',action='store_true');p.add_argument('--only',nargs='*',help='rebuild these kinds and keep the other index entries');args=p.parse_args()
 with ZipFile(args.apk) as archive:
  generate(VillageSource(archive),args)

def generate(source,args):
 if args.only:require(set(args.only)<=set(KINDS),'Unknown building family')
 tables={t:records(decoded_rows(source.read(f'logic/{t}.csv'))) for t in ['buildings','traps','weapons','special_abilities']};index={}
 target=ROOT/'reference/full-client/village-art.json';previous=json.loads(target.read_text()) if args.only else None
 if previous:require(previous['clientVersion']==source.version,'Rebuild all families when changing client')
 for kind in KINDS:
  if args.only and kind not in args.only:
   require(kind in previous['buildings'],f'--only needs an existing index entry for {kind}');index[kind]=previous['buildings'][kind];continue
  name={**data.MAPPING,**data.TRAPS}[kind];levels=[];groups={};extras={};raw=tables['traps' if kind in data.TRAPS else 'buildings'][name]
  raw=source.levels(name,raw)
  for index_,row in enumerate(inherited_levels(raw)):
   # A blank Weapon cell means "none" (the Town Hall 18 row), exactly like the progression importer.
   row={k:v for k,v in row.items() if k not in data.EXACT or k in raw[index_]}
   level=int(row.get('BuildingLevel',row.get('Level',1)));refs={};skipped={}
   declared=[(field,row[field]) for field in FIELDS if row.get(field)]+list(extra_refs(kind,row,tables))
   for field,export in declared:
    paths=list(dict.fromkeys([row['SWF'],'sc/building_bases.sc','sc/buildings2.sc']))
    path=next((p for p in paths if export in source.scene(p).exports),None);require(path is not None,f'Missing {export}')
    try:graph_for(source.scene(path),[export])
    except ValueError as error:
     # The strict reader cannot retain masked timelines (Giga Bomb fuse); record instead of approximating.
     skipped[field]=dict(export=export,reason=str(error));continue
    sceneId=path.split('/')[-1].removesuffix('.sc');ref=dict(scene=sceneId,export=export)
    group=variant(field)
    if group:
     entry=extras.setdefault(f'{group}-{level}',dict(level=level,refs={},groups={}))
     entry['refs'][field]=ref;entry['groups'].setdefault(path,set()).add(export)
    else:groups.setdefault(path,set()).add(export);refs[field]=ref
   action=int(row['AnimationActionFrame']) if row.get('AnimationActionFrame') else None
   levels.append(dict(level=level,refs=refs,**({'action':action} if action else {}),**({'skipped':skipped} if skipped else {})))
  scenes=build(source,groups,f'assets/village-native/{kind}',args.check)
  sha=emit(dict(kind=kind,levels=levels,scenes=scenes),f'assets/village-native/{kind}/graph.json',args.check)
  index[kind]=dict(path=f'assets/village-native/{kind}/graph.json',sha256=sha,levels=len(levels))
  variants={}
  for key,entry in sorted(extras.items()):
   prefix=f'assets/village-native/{kind}/{key}'
   scenes=build(source,entry['groups'],prefix,args.check)
   variants[key]=dict(path=f'{prefix}/graph.json',sha256=emit(dict(kind=kind,variant=key,levels=[dict(level=entry['level'],refs=entry['refs'])],scenes=scenes),f'{prefix}/graph.json',args.check))
  if variants:index[kind]['variants']=variants
  print(f'{kind}: {len(levels)} complete source level/state references'+(f', variants {", ".join(variants)}' if variants else ''),flush=True)
 if args.only:source.pins.update({k:v for k,v in previous['sources'].items() if k not in source.pins})
 result=dict(clientVersion=source.version,sources=dict(sorted(source.pins.items())),buildings=index);serialized=json.dumps(result,indent=2)+'\n'
 if args.check:require(target.read_text()==serialized,'Index differs')
 else:target.write_text(serialized)
if __name__=='__main__':main()

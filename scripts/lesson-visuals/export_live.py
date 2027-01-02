import bpy,os
for o in list(bpy.context.scene.objects):
 if o.type=='FONT':
  # Keep names, not fixed capacity labels (the interactive numbers change).
  if o.name.startswith(('Machine ID','Station name','Workshop title')):
   bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH')
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.type=='MESH' and o.name!='Studio floor':o.select_set(True)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'live-export.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False,export_apply=True)

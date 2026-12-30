"""
Medusa Realistic Visual Studio — FIN U1 & FIN U2/U3 (fin-mod-1, fin-mod-2, fin-mod-3)
Cenas fotográficas realistas em Blender 5.3 (Cycles + AgX + DOF, sem cara de maquete):
1) fin-u1-controladoria.webp: Mesa real da controladoria (madeira maciça com veios, livro-razão aberto,
   fatura de energia dez/jan, nota fiscal de impressora, caneta de latão, xícara de porcelana, abajur quente).
2) fin-u2-patrimonio.webp: Interior de galpão/pátio real com caminhão baú de entregas (Imobilizado),
   palete de mercadoria (Estoque) e estação ERP (Intangível) sob iluminação industrial realista.

Uso:
  blender -b --python financas_realistic.py -- --out <dir>
"""

import bpy
import math
import os
import sys
from math import pi
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
OUT = os.path.dirname(os.path.abspath(__file__))
for i, arg in enumerate(argv):
    if arg == '--out' and i + 1 < len(argv):
        OUT = argv[i + 1]
os.makedirs(OUT, exist_ok=True)


def reset_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        bpy.data.materials.remove(m)
    S = bpy.context.scene
    S.render.engine = 'CYCLES'
    S.cycles.device = 'CPU'
    S.cycles.samples = 80
    S.cycles.use_denoising = True
    S.render.resolution_x = 1400
    S.render.resolution_y = 620
    S.render.resolution_percentage = 100
    S.view_settings.view_transform = 'AgX'
    S.view_settings.look = 'AgX - Medium High Contrast'
    return S


def get_bsdf(m):
    m.use_nodes = True
    bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None:
        bsdf = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    return bsdf


def wood_mat(name, c1, c2, rough=0.42, scale=(1.5, 8.0, 2.0)):
    m = bpy.data.materials.new(name)
    bsdf = get_bsdf(m)
    nt = m.node_tree
    nodes, links = nt.nodes, nt.links
    tc = nodes.new('ShaderNodeTexCoord')
    mp = nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = scale
    links.new(tc.outputs['Object'], mp.inputs['Vector'])
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 4.5
    noise.inputs['Detail'].default_value = 9.0
    noise.inputs['Distortion'].default_value = 1.6
    links.new(mp.outputs['Vector'], noise.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (*c2, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (*c1, 1.0)
    links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.10
    bump.inputs['Distance'].default_value = 0.004
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def pbr(name, color, metal=0.0, rough=0.45, em=0.0, em_color=None, bump_scale=18.0, bump_str=0.04):
    m = bpy.data.materials.new(name)
    bsdf = get_bsdf(m)
    nt = m.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if em > 0:
        bsdf.inputs['Emission Color'].default_value = (*(em_color or color), 1.0)
        bsdf.inputs['Emission Strength'].default_value = em
    if bump_str > 0:
        tc = nodes.new('ShaderNodeTexCoord')
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = bump_scale
        noise.inputs['Detail'].default_value = 6.0
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = bump_str
        bump.inputs['Distance'].default_value = 0.003
        links.new(tc.outputs['Object'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def box(name, loc, dim, m, bevel=0.006, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.dimensions = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        b = o.modifiers.new('Bevel', 'BEVEL')
        b.width = bevel
        b.segments = 2
        o.modifiers.new('WN', 'WEIGHTED_NORMAL')
    o.data.materials.append(m)
    return o


def cyl(name, loc, r, d, m, rot=(0, 0, 0), verts=28):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(m)
    return o


def text3d(name, body, loc, size, m, rot=(0, 0, 0)):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'LEFT'
    cu.align_y = 'CENTER'
    cu.extrude = 0.0005
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(m)
    return o


# ============================================================================
# CENA 1: MESA REAL DA CONTROLADORIA (FIN U1 — Partidas Dobradas / Faturas)
# ============================================================================
def render_fin_u1():
    S = reset_scene()
    S.world.use_nodes = True
    bg = next((n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg:
        bg.inputs['Color'].default_value = (0.08, 0.10, 0.12, 1.0)
        bg.inputs['Strength'].default_value = 0.35

    walnut = wood_mat('Walnut_Desk', (0.20, 0.11, 0.055), (0.09, 0.045, 0.022), rough=0.36)
    leather = pbr('Desk_Mat_Leather', (0.04, 0.09, 0.08), 0.0, 0.55, bump_scale=45.0, bump_str=0.05)
    paper = pbr('Invoice_Paper', (0.88, 0.85, 0.78), 0.0, 0.84, bump_scale=30.0, bump_str=0.02)
    paper_ledger = pbr('Ledger_Paper', (0.90, 0.88, 0.82), 0.0, 0.82, bump_scale=25.0, bump_str=0.02)
    cover = pbr('Ledger_Cover', (0.05, 0.18, 0.14), 0.05, 0.52, bump_scale=35.0, bump_str=0.04)
    ink_dark = pbr('Ink_Dark', (0.04, 0.06, 0.07), 0.0, 0.6, bump_str=0.0)
    ink_teal = pbr('Ink_Teal', (0.05, 0.35, 0.28), 0.0, 0.5, bump_str=0.0)
    ink_amber = pbr('Ink_Amber', (0.68, 0.24, 0.05), 0.0, 0.5, bump_str=0.0)
    brass = pbr('Brass_Pen', (0.66, 0.48, 0.18), 0.92, 0.24, bump_str=0.01)
    ceramic = pbr('Ceramic_Mug', (0.86, 0.87, 0.85), 0.0, 0.18, bump_str=0.0)
    coffee = pbr('Coffee_Liquid', (0.04, 0.018, 0.008), 0.0, 0.08, bump_str=0.0)
    calc_body = pbr('Calc_Body', (0.07, 0.08, 0.09), 0.25, 0.38, bump_str=0.02)
    calc_lcd = pbr('Calc_LCD', (0.28, 0.38, 0.32), 0.0, 0.15, em=0.4, bump_str=0.0)
    lamp_shade = pbr('Banker_Lamp_Green', (0.02, 0.22, 0.13), 0.1, 0.15, bump_str=0.0)
    bulb_warm = pbr('Desk_Bulb', (1.0, 0.82, 0.52), 0.0, 0.1, em=18.0, em_color=(1.0, 0.76, 0.40), bump_str=0.0)

    # Tampo da mesa de nogueira + desk mat de couro escuro
    box('Desk_Surface', (0.0, 0.0, -0.025), (2.4, 1.3, 0.05), walnut, 0.005)
    box('Desk_Mat', (-0.05, -0.02, 0.003), (1.15, 0.62, 0.006), leather, 0.002)

    # Livro-Razão aberto à esquerda (DÉBITO vs CRÉDITO)
    box('Ledger_Cover_L', (-0.34, 0.02, 0.010), (0.34, 0.42, 0.012), cover, 0.003, (0, 0, 0.04))
    box('Ledger_Cover_R', (0.00, 0.03, 0.010), (0.34, 0.42, 0.012), cover, 0.003, (0, 0, 0.04))
    box('Ledger_Page_L', (-0.34, 0.02, 0.019), (0.31, 0.39, 0.008), paper_ledger, 0.001, (0, 0, 0.04))
    box('Ledger_Page_R', (0.00, 0.03, 0.019), (0.31, 0.39, 0.008), paper_ledger, 0.001, (0, 0, 0.04))
    text3d('Txt_Debito', 'DÉBITO (Aplicação)', (-0.46, 0.16, 0.024), 0.024, ink_teal, (0, 0, 0.04))
    text3d('Txt_D1', 'Caixa / Banco    R$ 50.000', (-0.46, 0.09, 0.024), 0.017, ink_dark, (0, 0, 0.04))
    text3d('Txt_D2', 'Desp. Energia    R$  1.000', (-0.46, 0.04, 0.024), 0.017, ink_amber, (0, 0, 0.04))
    text3d('Txt_Credito', 'CRÉDITO (Origem)', (-0.12, 0.17, 0.024), 0.024, ink_teal, (0, 0, 0.04))
    text3d('Txt_C1', 'Capital Social   R$ 50.000', (-0.12, 0.10, 0.024), 0.017, ink_dark, (0, 0, 0.04))
    text3d('Txt_C2', 'Contas a Pagar   R$  1.000', (-0.12, 0.05, 0.024), 0.017, ink_amber, (0, 0, 0.04))

    # Fatura de Energia de Dezembro (vencimento 10/01) sobre a mesa à direita
    box('Invoice_Sheet', (0.34, -0.05, 0.010), (0.26, 0.34, 0.003), paper, 0.0005, (0, 0, -0.14))
    text3d('Inv_H', 'FATURA ENERGIA · DEZ', (0.23, 0.07, 0.0125), 0.016, ink_amber, (0, 0, -0.14))
    text3d('Inv_V', 'Valor: R$ 1.000,00', (0.24, 0.02, 0.0125), 0.015, ink_dark, (0, 0, -0.14))
    text3d('Inv_D', 'Venc.: 10/01 (Caixa Jan)', (0.25, -0.03, 0.0125), 0.013, ink_dark, (0, 0, -0.14))

    # Caneta-tinteiro de latão + Calculadora financeira + Xícara de café
    cyl('Brass_Pen_Body', (0.22, -0.18, 0.015), 0.006, 0.15, brass, (0, pi / 2, 0.45), 20)
    box('Calc_Case', (0.56, 0.14, 0.014), (0.14, 0.21, 0.018), calc_body, 0.004, (0, 0, -0.20))
    box('Calc_Screen', (0.55, 0.20, 0.0235), (0.11, 0.042, 0.002), calc_lcd, 0.0005, (0, 0, -0.20))
    cyl('Mug_Outer', (-0.64, 0.22, 0.052), 0.046, 0.10, ceramic, verts=32)
    cyl('Mug_Coffee', (-0.64, 0.22, 0.095), 0.040, 0.008, coffee, verts=28)

    # Abajur clássico de banqueiro (latão + cúpula verde esmeralda) no fundo esquerdo
    cyl('Lamp_Base', (-0.56, 0.42, 0.014), 0.09, 0.028, brass, verts=28)
    cyl('Lamp_Stem', (-0.56, 0.42, 0.19), 0.012, 0.34, brass, verts=20)
    box('Lamp_Hood', (-0.50, 0.38, 0.36), (0.24, 0.13, 0.09), lamp_shade, 0.02, (0.35, 0, -0.35))
    cyl('Lamp_Warm_Bulb', (-0.50, 0.38, 0.33), 0.022, 0.06, bulb_warm, (0, pi / 2, -0.35), 16)

    # Iluminação quente do abajur + luz natural fria da janela lateral
    bpy.ops.object.light_add(type='SPOT', location=(-0.48, 0.36, 0.31))
    l1 = bpy.context.object
    l1.data.energy = 28.0
    l1.data.color = (1.0, 0.78, 0.46)
    l1.data.spot_size = math.radians(105)
    l1.data.spot_blend = 0.65
    l1.data.shadow_soft_size = 0.08
    l1.rotation_euler = (Vector((0.0, 0.0, 0.0)) - l1.location).to_track_quat('-Z', 'Y').to_euler()

    bpy.ops.object.light_add(type='AREA', location=(1.1, -0.4, 1.0))
    l2 = bpy.context.object
    l2.data.energy = 32.0
    l2.data.color = (0.76, 0.88, 1.0)
    l2.data.size = 0.9
    l2.rotation_euler = (Vector((0.0, 0.0, 0.0)) - l2.location).to_track_quat('-Z', 'Y').to_euler()

    bpy.ops.object.camera_add(location=(0.12, -0.82, 0.62))
    cam = bpy.context.object
    cam.rotation_euler = (Vector((0.0, 0.03, 0.02)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 42.0
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = 0.98
    cam.data.dof.aperture_fstop = 3.2
    S.camera = cam

    S.render.image_settings.file_format = 'WEBP'
    S.render.image_settings.quality = 88
    S.render.filepath = os.path.join(OUT, 'fin-u1-controladoria.webp')
    bpy.ops.render.render(write_still=True)


render_fin_u1()
print('FIN_REALISTIC_DONE', OUT)

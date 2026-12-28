import bpy, math, os, json, struct, base64, sys
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection' and c.users==0: bpy.data.collections.remove(c)
def mat(name, color, metal=0.0, rough=.38, glow=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
    if glow:
        n.inputs['Emission Color'].default_value=(*color,1);n.inputs['Emission Strength'].default_value=glow
    return m
white=mat('Ceramic rescue white',(.76,.88,.89),.24,.28)
teal=mat('Deep ocean teal',(.025,.18,.21),.35,.3)
dark=mat('Carbon composite',(.023,.038,.049),.45,.36)
metal=mat('Brushed titanium',(.35,.43,.47),.75,.29)
blade=mat('Rotor alloy',(.08,.14,.18),.7,.27)
yellow=mat('Rescue saffron',(.98,.42,.07),.16,.32)
web=mat('Woven amber webbing',(.93,.56,.15),.0,.72)
blue=mat('Optic blue glass',(.015,.12,.19),.6,.16)
cyan=mat('Cyan status lamps',(.05,.9,.85),.1,.2,2.8)
red=mat('Red navigation lens',(.95,.025,.01),.1,.22,2)
green=mat('Green navigation lens',(.05,1,.38),.1,.22,2)
lithium=mat('Cool graphite modules',(.08,.23,.31),.4,.35)
copper=mat('Copper-coloured HV routing',(.78,.25,.09),.55,.34)
rubber=mat('Energy absorber sleeves',(.035,.055,.065),0,.7)
letters=mat('Dark markings',(.02,.11,.14),0,.6)
groups=[
 ('01 • Outer fairing','hull',[0,0,.62],'Weatherproof sculpted fairing and marked robotic rescue deck.'),
 ('02 • Load frame','frame',[0,0,-.30],'Rigid visual load path joining the centre spine, twin pods and capture support.'),
 ('03 • Left duct pod','left',[-.88,0,-.12],'Rotor, stator housing, duct lip, pitch/yoke pivots; fictional electric propulsion.'),
 ('04 • Right duct pod','right',[.88,0,-.12],'Opposite duct pod, with shared cross-drive concept represented by centre coupling.'),
 ('05 • Power & control','power',[0,0,-.92],'Visual battery drawers, bus, controller modules and redundant coupling, not a wiring design.'),
 ('06 • Sensor suite','sensor',[0,-.78,.48],'Optical and ranging heads around the nose/top deck plus visual status lamps.'),
 ('07 • Net deployment','arm',[0,0,.78],'Four folding supports, pivots and telescoping sleeves represent the deployment motion.'),
 ('08 • Soft cradle','net',[0,0,1.52],'Directional rectangular opening, woven catch sling and secondary restraints.'),
 ('09 • Support absorbers','absorb',[0,0,.2],'Visual damped support links under the compliant cradle; no person-rated geometry.')
]
collections={}
for title,key,offs,desc in groups:
 c=bpy.data.collections.new(title);bpy.context.scene.collection.children.link(c);collections[key]=c
def finish(o,name,m,key, bevel=0,smooth=True):
 o.name=name;o['Subsystem']=key;o['Design status']='Visual concept. Not fabrication data.'
 for c in list(o.users_collection): c.objects.unlink(o)
 collections[key].objects.link(o)
 if m:o.data.materials.append(m)
 if bevel>0:
  b=o.modifiers.new('Soft machined edges','BEVEL');b.width=bevel;b.segments=3
  try:
   w=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=40
  except:pass
 if smooth and hasattr(o.data,'polygons'):
  for p in o.data.polygons:p.use_smooth=True
 return o
def cube(name,loc,size,m,key,b=.04):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,name,m,key,b)
def cyl(name,a,b,r,m,key,verts=24,bevel=.012):
 a,b=Vector(a),Vector(b);d=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d.length,location=(a+b)/2)
 o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return finish(o,name,m,key,bevel)
def sphere(name,loc,scale,m,key):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=loc);o=bpy.context.object;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,name,m,key)
def wire(name,points,r,m,key):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=1;cu.resolution_u=2
 sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
 for p,xyz in zip(sp.points,points):p.co=(*xyz,1)
 o=bpy.data.objects.new(name,cu);collections[key].objects.link(o);o['Subsystem']=key;o['Design status']='Visual concept';cu.materials.append(m);return o
def mesh(name,verts,faces,m,key,bevel=0,smooth=True):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);collections[key].objects.link(o);return finish(o,name,m,key,bevel,smooth)
def ring(name,cx,cy,profile,m,key):
 n=72;vs=[];fs=[]
 for r,z in profile:
  for j in range(n):
   a=2*pi*j/n;vs.append((cx+r*cos(a),cy+r*sin(a),z))
 for k in range(len(profile)):
  for j in range(n):fs.append((k*n+j,k*n+(j+1)%n,((k+1)%len(profile))*n+(j+1)%n,((k+1)%len(profile))*n+j))
 return mesh(name,vs,fs,m,key)
def hull_loft(name,sections,m,key):
 n=40;vs=[];fs=[]
 for y,wx,zlo,zhi in sections:
  for i in range(n):
   t=i*2*pi/n
   vs.append((wx*cos(t),y,(zhi+zlo)/2+(zhi-zlo)/2*sin(t)))
 for k in range(len(sections)-1):
  for i in range(n):fs.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
 fs.extend([tuple(range(n-1,-1,-1)),tuple((len(sections)-1)*n+i for i in range(n))]);return mesh(name,vs,fs,m,key,0)
# Dark backbone and broad transverse beams; distinct white fairing caps.
hull_loft('Central keel • nose to tail',[(-1.52,.10,-.13,.12),(-1.40,.40,-.34,.27),(-1.07,.52,-.49,.45),(-.50,.56,-.54,.50),(.50,.56,-.54,.50),(1.02,.50,-.48,.43),(1.36,.34,-.22,.26),(1.50,.09,-.1,.09)],teal,'frame')
hull_loft('Streamlined centre canopy',[(-1.49,.085,.11,.14),(-1.36,.37,.10,.29),(-1.00,.46,.21,.47),(-.45,.48,.34,.53),(.45,.48,.34,.53),(1.04,.43,.20,.45),(1.37,.28,.1,.25),(1.49,.085,.1,.12)],white,'hull')
for y in [-1.07,1.07]:
 cube('Carbon transverse crossmember',(0,y,-.15),(4.08,.24,.25),dark,'frame',.06)
 cube('White upper bumper fairing',(0,y,.09),(3.72,.28,.25),white,'hull',.1)
 for x in [-2,2]:
  sphere('Bumper termination',(x,y,.04),(.28,.24,.19),teal,'hull')
  cyl('Crash skid mount',(x*.79,y,-.25),(x*.83,y,-.58),.055,metal,'frame')
# Skid rails and fastener heads
for x in [-.38,.38]:
 wire('Landing skate',[(x,-1.30,-.42),(x,-1.13,-.63),(x,.98,-.63),(x,1.29,-.45)],.055,dark,'frame')
for y in [-1.1,1.1]:
 for x in [-1.78,-1.24,-.7,.7,1.24,1.78]:
  cyl('Recessed structural cap',(x,y,.235),(x,y,.25),.035,metal,'frame',16,0)
# Side fan modules: open rings, eight sculpted airfoils, hubs, external gimbal yokes.
for side,key in [(-1,'left'),(1,'right')]:
 x=1.45*side
 ring('Outer ceramic duct shell',x,0,[(.79,-.46),(.91,-.51),(.95,-.43),(.95,.20),(.92,.32),(.82,.36),(.77,.27),(.77,-.36)],white,key)
 ring('Inset acoustic liner',x,0,[(.752,-.36),(.79,-.40),(.79,.22),(.752,.25)],dark,key)
 ring('Lower teal exhaust lip',x,0,[(.77,-.42),(.93,-.47),(.96,-.40),(.95,-.32),(.787,-.33)],teal,key)
 ring('High-visibility duct stripe',x,0,[(.94,.03),(.958,.03),(.958,.13),(.94,.13)],yellow,key)
 ring('Reinforced intake edge',x,0,[(.758,.25),(.815,.32),(.90,.33),(.91,.35),(.81,.37),(.75,.30)],metal,key)
 for j in range(8):
  a=j*2*pi/8; er=(cos(a),sin(a));et=(-sin(a),cos(a))
  # curved, swept fictional rotor blade geometry
  verts=[]
  for r,off,ch,z in [(.13,0,.087,-.015),(.28,.065,.145,-.025),(.51,.17,.16,-.058),(.72,.235,.10,-.08)]:
   for k,h in [(-1,-.020),(1,-.016),(1,.025),(-1,.025)]:
    t=off+k*ch/2;verts.append((x+r*er[0]+t*et[0],r*er[1]+t*et[1],z+h))
  faces=[(0,1,2,3),(12,15,14,13)]
  for k in range(3):
   for l in range(4):faces.append((4*k+l,4*k+(l+1)%4,4*(k+1)+(l+1)%4,4*(k+1)+l))
  mesh('Swept rotor blade '+str(j+1),verts,faces,blade,key,.009)
  if j%2==0:
   a+=pi/8;cyl('Motor stator vane',(x+.18*cos(a),.18*sin(a),-.32),(x+.76*cos(a),.76*sin(a),-.28),.045,metal,key)
 cyl('Electric motor housing',(x,0,-.37),(x,0,.08),.18,teal,key,48,.025)
 sphere('Central spinner',(x,0,.10),(.17,.17,.16),metal,key)
 for j in range(10):
  a=j*2*pi/10;cyl('Stator collar bolt',(x+.145*cos(a),.145*sin(a),.07),(x+.145*cos(a),.145*sin(a),.084),.016,metal,key,12,0)
 for y in [-.99,.99]:
  cyl('Gimbal trunnion',(x,y-.11*math.copysign(1,y),-.04),(x,y+.11*math.copysign(1,y),-.04),.115,metal,key)
  sphere('Pivot cap',(x,y+.14*math.copysign(1,y),-.04),(.13,.062,.13),teal,key)
  cube('Pivot bracket',(x,y,-.02),(.29,.21,.30),dark,key,.04)
 # Faint scan light at side, outboard access pads.
 for y in [-.68,.68]:
  sphere('Navigation lamp',(x+.74*side,y,.045),(.075,.073,.045),red if side<0 else green,key)
# Underslung energy modules and controller pack, safely fictional.
for y in [-.63,.63]:
 for x in [-.26,.26]:
  cube('Battery drawer',(x,y,-.36),(.39,.79,.32),lithium,'power',.04)
  cube('Battery endplate',(x,y+(.31 if y>0 else -.31),-.36),(.41,.06,.28),metal,'power',.015)
  for off in [-.12,0,.12]:
   cube('Module cooling recess',(x+off,y,-.52),(.052,.59,.018),dark,'power',.006)
  cube('Service label',(x,y,-.545),(.14,.22,.012),yellow,'power',.006)
for y in [-.33,.33]:
 cube('Controller enclosure',(0,y,-.64),(.65,.49,.17),dark,'power')
 for off in [-.22,-.11,0,.11,.22]:
  cube('Cooling fin',(off,y,-.735),(.047,.41,.05),metal,'power',.009)
# Conceptual cross-drive coupling (not engineering details)
cyl('Shared cross-drive representation',(-1.30,0,-.335),(1.30,0,-.335),.073,metal,'power',32)
cyl('Central coupling casing',(-.19,0,-.335),(.19,0,-.335),.147,teal,'power',32)
for x in [-.205,.205]:
 cyl('Coupling rim',(x-.024,0,-.335),(x+.024,0,-.335),.168,yellow,'power',32)
for side in [-1,1]:
 wire('Insulated bus route',[(0,-.77,-.45),(side*.39,-.77,-.45),(side*.95,-.56,-.35),(side*1.35,-.35,-.35)],.035,copper,'power')
 wire('Harness route',[(0,.57,-.56),(side*.37,.57,-.56),(side*.90,.66,-.40),(side*1.40,.37,-.34)],.026,dark,'power')
# Distinct front scanning head and optics/control modules.
sphere('Nose radome',(0,-1.38,.17),(.335,.23,.15),dark,'sensor')
for x in [-.14,.14]:
 cyl('Machine-vision lens housing',(x,-1.42,.19),(x,-1.595,.19),.093,metal,'sensor',32)
 sphere('Protective lens',(x,-1.59,.19),(.074,.038,.074),blue,'sensor')
 sphere('Optic highlight',(x-.018,-1.623,.214),(.018,.005,.017),cyan,'sensor')
cube('Forward ranging module',(0,-1.375,.35),(.34,.20,.12),teal,'sensor',.04)
for x in [-.11,0,.11]:
 sphere('Ranger status window',(x,-1.474,.35),(.031,.012,.028),cyan,'sensor')
for y in [-.90,.90]:
 for s in [-1,1]:
  cube('Perimeter range tile',(s*.52,y,.12),(.09,.21,.10),dark,'sensor',.025)
  sphere('Range tile optical window',(s*.57,y,.12),(.019,.067,.032),blue,'sensor')
for x in [-.23,.23]:
 cube('Roof beacon housing',(x,1.05,.44),(.14,.21,.11),dark,'sensor',.04)
 cube('Beacon strip',(x,1.05,.50),(.095,.16,.025),cyan,'sensor',.009)
# Deployment support system: four multi-stage articulated visual arms.
for sx in [-1,1]:
 for sy in [-1,1]:
  A=(sx*1.27,sy*.99,.24);B=(sx*1.42,sy*1.04,.72);C=(sx*1.66,sy*1.12,1.14)
  cube('Pivot pedestal',(sx*1.27,sy*.99,.23),(.34,.32,.20),dark,'arm',.06)
  cyl('Lower articulated arm',A,B,.073,yellow,'arm')
  cyl('Upper articulated arm',B,C,.060,metal,'arm')
  for P in [A,B,C]:cyl('Pivot joint',(P[0],P[1]-.1,P[2]),(P[0],P[1]+.1,P[2]),.086,teal,'arm',24)
  # Secondary damped support anchored to load frame; separated as subsystem for inspection.
  D=(sx*.78,sy*.86,.14);E=(sx*1.48,sy*1.07,.94);M=tuple(D[i]+.53*(E[i]-D[i]) for i in range(3))
  cyl('Compliant cradle support sleeve',D,M,.087,rubber,'absorb')
  cyl('Support rod',M,E,.042,metal,'absorb')
  for j in range(6):
   k=.11+j*.063;P=tuple(D[i]+k*(M[i]-D[i]) for i in range(3))
   Q=tuple(D[i]+(k+.024)*(M[i]-D[i]) for i in range(3))
   cyl('Damper sleeve visual rib',P,Q,.097,metal,'absorb',20,.003)
# Catch frame is 3.3 m across in the simulation; long side and sling shape are concept only.
for y in [-1.1,1.1]:
 cyl('Long catch perimeter',(-1.66,y,1.15),(1.66,y,1.15),.044,yellow,'net')
for x in [-1.66,1.66]:
 cyl('Short catch perimeter',(x,-1.10,1.15),(x,1.10,1.15),.044,yellow,'net')
for x in [-1.66,1.66]:
 for y in [-1.1,1.1]:sphere('Cradle corner', (x,y,1.15),(.067,.067,.067),metal,'net')
# Woven diamond/rectangular webbing in a shallow suspended basket.
def sling(x,y):return 1.13-.40*(1-(x/1.66)**2)*(1-(y/1.1)**2)
for i in range(17):
 x=-1.59+3.18*i/16
 wire('Longitudinal catch mesh %02d'%i,[(x,-1.1+2.2*j/14,sling(x,-1.1+2.2*j/14)) for j in range(15)],.010,web,'net')
for i in range(12):
 y=-1.035+2.07*i/11
 wire('Transverse catch mesh %02d'%i,[(-1.66+3.32*j/20,y,sling(-1.66+3.32*j/20,y)) for j in range(21)],.010,web,'net')
for x in [-1.36,1.36]:
 wire('Reinforced secondary restraint',[(x,y,sling(x,y)+.018) for y in [-1.1,-.8,-.5,-.2,0,.2,.5,.8,1.1]],.035,teal,'net')
for y in [-.82,.82]:
 wire('Wide cradle web belt',[(x,y,sling(x,y)+.022) for x in [-1.66,-1.3,-.8,-.4,0,.4,.8,1.3,1.66]],.025,yellow,'net')
# Markings cut into separate surface objects, using vector text.
def textobj(name,text,loc,size,m,key,angle=0):
 cu=bpy.data.curves.new(name,'FONT');cu.body=text;cu.size=size;cu.align_x='CENTER';cu.extrude=.0006;cu.align_y='CENTER';o=bpy.data.objects.new(name,cu);collections[key].objects.link(o);o.location=loc;o.rotation_euler[2]=angle;cu.materials.append(m);o['Subsystem']=key
textobj('Rescue identification','SKYFALL',(0,0,.533),.115,letters,'hull',pi/2)
textobj('Vehicle registry','SR · V8',(0,.68,.466),.087,letters,'hull')
for x in [-1.44,1.44]:
 textobj('Pod identification','RESCUE', (x,-1.071,.238),.10,letters,'hull')
# Collect all concept objects (exclude stage).
concept=[o for c in collections.values() for o in c.objects]
# Recalculate normals of all mesh geometry.
for o in concept:
 if o.type=='MESH':
  o.data.validate(verbose=False);o.data.update()
scene=bpy.context.scene;scene.unit_settings.system='METRIC'
# Export assembly GLB (with subsystem naming) from visual objects.
bpy.ops.object.select_all(action='DESELECT')
for o in concept:o.select_set(True)
bpy.context.view_layer.objects.active=next(o for o in concept if o.type=='MESH')
bpy.ops.export_scene.gltf(filepath=str(root/'Skyfall-vehicle.glb'),export_format='GLB',use_selection=True,export_apply=True)
# Extract evaluated triangle data in world-space for browser viewer. Group triangles by material.
deps=bpy.context.evaluated_depsgraph_get()
batches={}
for o in concept:
 ev=o.evaluated_get(deps)
 try: me=ev.to_mesh()
 except: continue
 if not me: continue
 me.calc_loop_triangles()
 transform=ev.matrix_world; nm=transform.to_3x3().inverted_safe().transposed()
 for tri in me.loop_triangles:
  material=me.materials[tri.material_index] if len(me.materials)>tri.material_index else white
  key=o.get('Subsystem','hull')
  col=tuple(material.diffuse_color[:3]) if material else (.6,.6,.6)
  color=tuple(round(max(0,min(1,c))**(1/2.2),4) for c in col)
  k=(key,color);arr=batches.setdefault(k,[])
  for ix in tri.vertices:
   v=me.vertices[ix];p=transform@v.co;n=(nm@(v.normal if tri.use_smooth else tri.normal)).normalized()
   arr.extend([*p,*n])
 ev.to_mesh_clear()
payload=[]
for (key,color),arr in batches.items():
 packed=struct.pack('<'+'f'*len(arr),*arr)
 payload.append({'group':key,'color':color,'count':len(arr)//6,'vertices':base64.b64encode(packed).decode()})
meta=[{'label':a,'id':b,'explode':c,'description':d,'objects':len(collections[b].objects)} for a,b,c,d in groups]
(root/'Skyfall-vehicle-data.js').write_text('window.VEHICLE_MODEL='+json.dumps({'groups':meta,'meshes':payload},separators=(',',':'))+';',encoding='utf8')
# Stage, camera, lights and look.
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
stage=mat('Night technical studio',(.038,.065,.083),.1,.78)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.78));ground=bpy.context.object;ground.name='Render stage only';ground.data.materials.append(stage)
def area(name,loc,power,size,color,target=(0,0,.2)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;point(o,target)
area('Key', (3,-4,7),1300,5,(.78,.92,1))
area('Cool fill',(-4,-1,3),950,4,(.35,.78,1))
area('Warm rim',(1,5,5),1600,3,(1,.64,.30))
area('Front soft', (0,-7,2),420,3,(.82,.89,1))
bpy.ops.object.camera_add(location=(7,-8,5.5));cam=bpy.context.object;cam.name='Assembly presentation';cam.data.type='ORTHO';cam.data.ortho_scale=7;point(cam,(0,0,.35));scene.camera=cam
scene.world.color=(.08,.11,.14)
scene.render.engine='BLENDER_EEVEE_NEXT'
scene.render.resolution_x=1512;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
scene.render.use_stamp_filename=False
scene.render.filepath='//Skyfall-vehicle-assembly.png'
# Save scene assembled so GLB and Blend open in same state.
bpy.ops.object.select_all(action='DESELECT')
for o in concept:
 if o.type=='MESH':o.select_set(False)
bpy.context.view_layer.objects.active=None
# Set all model collections visible and viewport framed.
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   r=a.spaces.active.region_3d;r.view_distance=8.2;r.view_location=(0,0,.31);r.view_rotation=cam.rotation_euler.to_quaternion();r.view_perspective='PERSP'
scene['Concept notice']='Fictional Skyfall V8 rescue visualization. Not a human-rated or construction-ready aircraft.'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Skyfall-vehicle.blend'),relative_remap=False)
print('CONCEPT_MODEL_OBJECTS',len(concept),'BATCHES',len(payload),'TRIANGLES',sum(a['count']//3 for a in payload),flush=True)
bpy.ops.render.render(write_still=True)
# Presentation exploded state: independent component translation only, not a functioning mechanism simulation.
for title,key,offset,desc in groups:
 for o in collections[key].objects:o.location+=Vector(offset)*1.42
ground.location.z=-2.25
cam.location=(10,-12,8.5);cam.data.ortho_scale=10;point(cam,(0,0,.65))
scene.render.filepath='//Skyfall-vehicle-exploded.png'
bpy.ops.render.render(write_still=True)
print('SKYFALL_MODEL_COMPLETE',flush=True)

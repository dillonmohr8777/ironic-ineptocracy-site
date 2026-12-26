import mediapipe as mp,json,cv2,re
from mediapipe.tasks import python as P;from mediapipe.tasks.python import vision as V
src=open('depth.py').read();from crops import box
L=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path='face.task'),num_faces=1,min_face_detection_confidence=.2))
for n,(x0,y0,x1,y1) in box.items():
    im=cv2.cvtColor(cv2.imread(f'in/{n}.jpg'),cv2.COLOR_BGR2RGB)[y0:y1,x0:x1];im=cv2.resize(im,(1200,1500),interpolation=cv2.INTER_CUBIC)
    r=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=im.copy()))
    if not r.face_landmarks: print(n,'NO FACE');continue
    q=[[round(p.x,4),round(p.y,4),round(p.z,4)] for p in r.face_landmarks[0]]
    json.dump(q,open(f'fit/{n}.json','w'));e=lambda i:q[i]
    print(n,'eyes',e(33)[:2],e(263)[:2],'chin',e(152)[:2],'top',e(10)[:2])

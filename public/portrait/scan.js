// Self-hosted, one-shot worker. Only landmark models are enabled.
// The caller terminates it on completion, cancellation or timeout.
import Human from "./human.js"
self.onmessage=async ({data:{task,rgba,width,height}})=>{
  try{
    const face=task==="face"
    const human=new Human({
      backend:"cpu",modelBasePath:new URL("./",self.location.href).href,
      debug:false,cacheModels:false,async:false,cacheSensitivity:0,
      filter:{enabled:false,return:false},gesture:{enabled:false},
      hand:{enabled:false},object:{enabled:false},segmentation:{enabled:false},
      face:{
        enabled:face,detector:{rotation:false,maxDetected:2,skipFrames:0,skipTime:0,minConfidence:.4},
        mesh:{enabled:true},iris:{enabled:false},emotion:{enabled:false},description:{enabled:false},
        attention:{enabled:false},antispoof:{enabled:false},liveness:{enabled:false}
      },
      body:{enabled:!face,modelPath:"movenet-lightning.json",minConfidence:.14,skipTime:0,skipFrames:0}
    })
    const pixels=new Float32Array(width*height*3)
    for(let i=0,j=0;i<rgba.length;i+=4){pixels[j++]=rgba[i];pixels[j++]=rgba[i+1];pixels[j++]=rgba[i+2]}
    await human.load()
    const input=human.tf.tensor4d(pixels,[1,height,width,3])
    const result=await human.detect(input)
    input.dispose()
    if(result.error)throw new Error("Unavailable")
    self.postMessage({faces:result.face.map(f=>f.mesh),body:result.body[0]?.keypoints??[]})
  }catch{self.postMessage({error:true})}
}

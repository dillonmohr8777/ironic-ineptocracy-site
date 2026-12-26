import Vision;import CoreImage;import AppKit
let dir=CommandLine.arguments[1],out=CommandLine.arguments[2];let ctx=CIContext()
for f in try! FileManager.default.contentsOfDirectory(atPath:dir) where f.hasSuffix(".png"){
 let img=CIImage(contentsOf:URL(fileURLWithPath:dir+"/"+f))!;let h=VNImageRequestHandler(ciImage:img)
 let p=VNGeneratePersonSegmentationRequest();p.qualityLevel = .accurate;p.outputPixelFormat=kCVPixelFormatType_OneComponent8
 let q=VNGenerateForegroundInstanceMaskRequest();try? h.perform([p]);try? h.perform([q])
 func save(_ m:CIImage,_ s:String){let k=m.transformed(by:CGAffineTransform(scaleX:img.extent.width/m.extent.width,y:img.extent.height/m.extent.height));try! ctx.writePNGRepresentation(of:k,to:URL(fileURLWithPath:out+"/"+f.replacingOccurrences(of:".png",with:s)),format:.L8,colorSpace:CGColorSpace(name:CGColorSpace.linearGray)!)}
 if let r=p.results?.first{save(CIImage(cvPixelBuffer:r.pixelBuffer),"-p.png")}
 if let r=q.results?.first,let b=try? r.generateScaledMaskForImage(forInstances:r.allInstances,from:h){save(CIImage(cvPixelBuffer:b),"-f.png")}
 print(f,p.results?.count ?? 0,q.results?.first?.allInstances.count ?? 0)
}

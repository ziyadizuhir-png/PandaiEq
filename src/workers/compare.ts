import {compareFitted} from "../audio/comparison.ts";
self.onmessage=e=>{
 const {revision,channels,fs,banks}=e.data;
 try{self.postMessage({revision,result:compareFitted(channels,fs,0,channels[0].length/fs,banks)})}
 catch(err){self.postMessage({revision,error:String(err)})}
};

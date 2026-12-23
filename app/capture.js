Dilo.capture=function installCapture(){
 class DiloCapture extends AudioWorkletProcessor {
  process(inputs){
    const channel=inputs[0]?.[0];
    if(channel)this.port.postMessage(channel);
    return true;
  }
 }
 registerProcessor('dilo-capture',DiloCapture);
};

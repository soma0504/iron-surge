// A single pointer (or F) owns a shot. The pulse survives frames without a
// physics step and is consumed exactly once, even with multiple substeps.
export class Trigger {
 constructor(){this.cancel()}
 cancel(){this.owner=null;this.pending=false;this.since=0}
 press(source,now){
  if(this.owner!==null||this.pending)return false
  this.owner=source;this.since=now
  return true
 }
 release(source,valid){
  if(this.owner!==source)return
  this.owner=null
  this.pending=!!valid
 }
 update(valid,now){
  if(!valid)this.cancel()
  return this.owner!==null&&now-this.since>=180
 }
 consume(){const pulse=this.pending;this.pending=false;return pulse}
}

package online.ottguild.ultron;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.net.Uri;
import android.provider.Settings;
import android.media.AudioManager;
import android.hardware.camera2.*;
import android.Manifest;
import java.util.*;

public final class Main extends Activity {
 static final String HOST="ultron-professor.mraprguild-cloud-sync.workers.dev";
 static final String ROOT="https://"+HOST+"/";
 WebView web; FrameLayout frame; PermissionRequest pending; ValueCallback<Uri[]> file;
 boolean resumed,torchPending,immersive;
 boolean trusted(Uri u){
  return u!=null&&"https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getUserInfo()==null&&(u.getPort()==-1||u.getPort()==443);
 }
 boolean home(){return web!=null&&web.getUrl()!=null&&trusted(Uri.parse(web.getUrl()));}
 void note(String s){ Toast.makeText(this,s,Toast.LENGTH_LONG).show(); }
 void bars(boolean hide){
  immersive=hide;
  getWindow().getDecorView().setSystemUiVisibility(hide?View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY:0);
  frame.requestApplyInsets();
 }
 public void onCreate(Bundle saved){
  super.onCreate(saved);
  frame=new FrameLayout(this);
  web=new WebView(this);frame.addView(web);setContentView(frame);
  frame.setOnApplyWindowInsetsListener((v,i)->{
   v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i.consumeSystemWindowInsets();
  });
  web.setBackgroundColor(0xff03060c);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setMediaPlaybackRequiresUserGesture(false);
  s.setUserAgentString(s.getUserAgentString()+" UltronAndroid/3.7");
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
    Uri u=req.getUrl();
    if(!req.isForMainFrame())return true;
    if(trusted(u)&&"/".equals(u.getPath()))return false;
    if(!home()||!resumed)return true;
    String scheme=u.getScheme();
    if("ultron-device".equals(scheme)&&"control".equals(u.getHost())){
     String cmd=u.getQueryParameter("cmd"),arg=u.getQueryParameter("name");
     if(cmd==null)return true;
     if("screen".equals(cmd)){bars("on".equals(arg));return true;}
     if(req.hasGesture())control(cmd,arg);
     else new AlertDialog.Builder(Main.this).setTitle("Confirm device action").setMessage(cmd+" "+(arg==null?"":arg)).setNegativeButton("Cancel",null).setPositiveButton("Continue",(d,n)->control(cmd,arg)).show();
    }else if(req.hasGesture()){
     if("https".equals(scheme)&&u.getUserInfo()==null)launch(new Intent(Intent.ACTION_VIEW,u));
     if("tel".equals(scheme)&&u.toString().matches("tel:[+]?[0-9]{3,15}"))launch(new Intent(Intent.ACTION_DIAL,u));
     if("sms".equals(scheme)&&u.toString().matches("sms:[+]?[0-9]{3,15}"))launch(new Intent(Intent.ACTION_SENDTO,u));
    }
    return true;
   }
   public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){
    if(req.isForMainFrame()&&trusted(req.getUrl())&&!isFinishing())new AlertDialog.Builder(Main.this).setTitle("Connection unavailable").setMessage("Check your connection and Android System WebView.").setPositiveButton("Retry",(d,w)->web.loadUrl(ROOT)).setNegativeButton("Close",(d,w)->finish()).show();
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest r){
    if(!home()||!trusted(r.getOrigin())||pending!=null||!resumed){r.deny();return;}
    ArrayList<String> needed=new ArrayList<>();
    for(String res:r.getResources()){
     String perm=PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)?Manifest.permission.RECORD_AUDIO:PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)?Manifest.permission.CAMERA:null;
     if(perm==null){r.deny();return;}
     if(checkSelfPermission(perm)!=PackageManager.PERMISSION_GRANTED)needed.add(perm);
    }
    if(needed.isEmpty())r.grant(r.getResources());
    else{pending=r;requestPermissions(needed.toArray(new String[0]),10);}
   }
   public void onPermissionRequestCanceled(PermissionRequest r){if(pending==r)pending=null;}
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(!home()||file!=null)return false;
    file=callback;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),20);}
    catch(Exception e){file=null;callback.onReceiveValue(null);}
    return true;
   }
  });
  web.loadUrl(ROOT);
 }
 public void onActivityResult(int c,int result,Intent data){
  super.onActivityResult(c,result,data);
  if(c==20&&file!=null){
   Uri u=result==RESULT_OK&&data!=null?data.getData():null;
   file.onReceiveValue(home()&&u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);file=null;
  }
 }
 public void onRequestPermissionsResult(int c,String[] perms,int[] grants){
  super.onRequestPermissionsResult(c,perms,grants);
  boolean ok=grants.length>0&&home();
  for(int g:grants)ok&=g==PackageManager.PERMISSION_GRANTED;
  if(c==10&&pending!=null){
   PermissionRequest r=pending;pending=null;
   if(ok&&trusted(r.getOrigin()))r.grant(r.getResources());else r.deny();
  }
  if(c==11&&ok)torch(torchPending);
 }
 void launch(Intent i){
  try{startActivity(i);}catch(Exception e){note("No available app for this action.");}
 }
 void control(String cmd,String arg){
  if(!home()||!resumed)return;
  switch(cmd){
   case "app": apps(arg==null?"":arg);break;
   case "apps": apps("");break;
   case "volume-up":case "volume-down":
    try{getSystemService(AudioManager.class).adjustStreamVolume(AudioManager.STREAM_MUSIC,cmd.endsWith("up")?AudioManager.ADJUST_RAISE:AudioManager.ADJUST_LOWER,AudioManager.FLAG_SHOW_UI);}catch(Exception e){note("Volume unavailable");}break;
   case "torch-on":case "torch-off":
    torchPending=cmd.endsWith("on");
    if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.CAMERA},11);else torch(torchPending);break;
   case "wifi":launch(new Intent(Settings.ACTION_WIFI_SETTINGS));break;
   case "bluetooth":launch(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS));break;
   case "settings":launch(new Intent(Settings.ACTION_SETTINGS));break;
   case "home":launch(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME));break;
  }
 }
 void torch(boolean on){
  try{
   CameraManager m=getSystemService(CameraManager.class);
   for(String id:m.getCameraIdList())if(Boolean.TRUE.equals(m.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE))){m.setTorchMode(id,on);return;}
  }catch(Exception e){note("Flashlight unavailable. Close any active camera first.");return;}
  note("Flashlight unavailable.");
 }
 String key(String s){return s.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{M}\\p{N}]","");}
 void apps(String name){
  PackageManager pm=getPackageManager();
  List<ResolveInfo> entries=pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0);
  TreeMap<String,ActivityInfo> choices=new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
  List<ActivityInfo> matches=new ArrayList<>();
  for(ResolveInfo e:entries){
   ActivityInfo a=e.activityInfo;
   if(!a.exported||a.packageName.equals(getPackageName()))continue;
   String label=e.loadLabel(pm).toString();
   choices.put(label+"\n"+a.packageName,a);
   if(!name.isEmpty()&&key(label).equals(key(name)))matches.add(a);
  }
  if(matches.size()==1){open(matches.get(0));return;}
  if(choices.isEmpty()){note("No launchable apps found.");return;}
  String[] labels=choices.keySet().toArray(new String[0]);
  new AlertDialog.Builder(this).setTitle(name.isEmpty()?"Open an app":"Choose an app for "+name).setItems(labels,(d,i)->open(choices.get(labels[i]))).setNegativeButton("Cancel",null).show();
 }
 void open(ActivityInfo a){launch(Intent.makeMainActivity(new ComponentName(a.packageName,a.name)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));}
 public void onResume(){super.onResume();resumed=true;web.onResume();if(immersive)bars(true);}
 public void onPause(){resumed=false;web.onPause();CookieManager.getInstance().flush();super.onPause();}
 public void onBackPressed(){
  if(immersive){bars(false);web.evaluateJavascript("if(typeof focusHud==='function') focusHud(false)",null);}
  else if(web.canGoBack())web.goBack();else super.onBackPressed();
 }
 public void onDestroy(){if(file!=null)file.onReceiveValue(null);frame.removeAllViews();web.destroy();super.onDestroy();}
}

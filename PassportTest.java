package io.tlon.foldtests;
import android.app.*;
import android.os.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.view.*;
import android.view.accessibility.*;
import java.io.*;
import java.util.*;

public class PassportTest extends Instrumentation {
  UiAutomation ui;
  File folder;
  Activity root;
  void tree(View v,PrintWriter out,String prefix) {
    out.println(prefix+v.getClass().getSimpleName()+" "+v.getId()+" "+v.getWidth()+"x"+v.getHeight()+" @"+v.getX()+","+v.getY()+" visibility="+v.getVisibility()+" alpha="+v.getAlpha()+" scroll="+v.getScrollX()+","+v.getScrollY());
    if(v instanceof ViewGroup){
      ViewGroup g=(ViewGroup)v;
      for(int i=0;i<g.getChildCount();i++)tree(g.getChildAt(i),out,prefix+" ");
    }
  }
  public void onCreate(Bundle args){super.onCreate(args); start();}
  void waitMs(long duration){SystemClock.sleep(duration);}
  void screen(String size) throws Exception {
    try(ParcelFileDescriptor.AutoCloseInputStream stream=new ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand("wm size "+size))) {while(stream.read()!=-1){}}
    waitMs(1800);
  }
  void dpi(int value) throws Exception {
    try(ParcelFileDescriptor.AutoCloseInputStream stream=new ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand("wm density "+value))) {while(stream.read()!=-1){}}
    waitMs(900);
  }
  void move(long start,int action,int x,int y) {
    MotionEvent e=MotionEvent.obtain(start, SystemClock.uptimeMillis(),action,x,y,0);
    e.setSource(InputDevice.SOURCE_TOUCHSCREEN);
    ui.injectInputEvent(e,true); e.recycle();
  }
  void swipe(double x0,double y0,double x1,double y1){
    Bitmap b=ui.takeScreenshot();
    int w=b.getWidth(), h=b.getHeight(); b.recycle();
    long time=SystemClock.uptimeMillis();
    move(time,MotionEvent.ACTION_DOWN,(int)(w*x0),(int)(h*y0));
    for(int i=1; i<=12; i++){
      move(time,MotionEvent.ACTION_MOVE,(int)(w*(x0+(x1-x0)*i/12.0)),(int)(h*(y0+(y1-y0)*i/12.0)));
      waitMs(16);
    }
    move(time,MotionEvent.ACTION_UP,(int)(w*x1),(int)(h*y1));waitMs(700);
  }
  void hold(String match) {
    AccessibilityNodeInfo node=find(ui.getRootInActiveWindow(),match);
    if(node==null){android.util.Log.w("PassportTest","NOT FOUND "+match);return;}
    Rect bound=new Rect();node.getBoundsInScreen(bound);
    if(bound.isEmpty()){android.util.Log.w("PassportTest","NOT FOUND on screen "+match);return;}
    long now=SystemClock.uptimeMillis();
    move(now,MotionEvent.ACTION_DOWN,bound.centerX(),bound.centerY());
    waitMs(760);
    move(now,MotionEvent.ACTION_UP,bound.centerX(),bound.centerY());
    waitMs(900);
  }
  void back(){
    ui.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_BACK);
    waitMs(900);
  }
  void font(double value)throws Exception{
    try(ParcelFileDescriptor.AutoCloseInputStream stream=new ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand("settings put system font_scale "+value))) {while(stream.read()!=-1){}}
    waitMs(4200);
  }
  void walk(AccessibilityNodeInfo node,PrintWriter out,int depth){
    if(node==null || depth>60)return;
    Rect r=new Rect();node.getBoundsInScreen(r);
    if(node.getText()!=null||node.getContentDescription()!=null||node.getViewIdResourceName()!=null||node.isClickable()||node.isEditable()){
      out.printf(Locale.ROOT,"%d %s %s %s %s %s %s %s%n",depth,r.toShortString(),node.getClassName(),node.isClickable()?"tap":"",node.isSelected()?"selected":"",node.getViewIdResourceName(),node.getText(),node.getContentDescription());
    }
    for(int i=0;i<node.getChildCount();i++)walk(node.getChild(i),out,depth+1);
  }
  void shot(String name) throws Exception {
    waitMs(800);
    clearLauncherAlert();
    android.util.Log.i("PassportTest","SCREEN "+name);
    java.util.concurrent.CountDownLatch loop=new java.util.concurrent.CountDownLatch(1);
    new Handler(Looper.getMainLooper()).post(loop::countDown);
    if(!loop.await(6,java.util.concurrent.TimeUnit.SECONDS)){
      try(PrintWriter out=new PrintWriter(new File(folder,name+".stacks"))){
        for(Map.Entry<Thread,StackTraceElement[]> item:Thread.getAllStackTraces().entrySet()){
          out.println(item.getKey().getName()+" :: "+item.getKey().getState());
          for (StackTraceElement st:item.getValue())out.println("  "+st);
        }
      }
      android.util.Log.e("PassportTest","NO UI ACK "+name);
    }
    Bitmap screen=ui.takeScreenshot();
    if(screen!=null){
      try(FileOutputStream out=new FileOutputStream(new File(folder,name+".png"))){
        screen.compress(Bitmap.CompressFormat.PNG,100,out);
      }
      screen.recycle();
    }
    try(PrintWriter out=new PrintWriter(new File(folder,name+".txt"))){
      walk(ui.getRootInActiveWindow(),out,0);
    }
    if(name.endsWith("-menu")||name.equals("home")||name.equals("signals")||name.equals("compact-chat")){
      android.accessibilityservice.AccessibilityServiceInfo settings=ui.getServiceInfo();
      settings.flags &= ~android.accessibilityservice.AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS;
      ui.setServiceInfo(settings);
      waitMs(200);
      try(PrintWriter out=new PrintWriter(new File(folder,name+".a11y"))){
        walk(ui.getRootInActiveWindow(),out,0);
      }finally{AccessibilityServiceInfoCompat.enable(ui);}
    }
  }
  void go(String destination) {
    Intent command=new Intent(Intent.ACTION_VIEW, Uri.parse("io.tlon.groups.preview://"+destination));
    command.setClassName(getTargetContext().getPackageName(),"io.tlon.landscape.MainActivity");
    command.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    getTargetContext().startActivity(command);
    waitMs(1300);
  }
  boolean matches(CharSequence value,String key){
    return value!=null && ((key.endsWith("*") && value.toString().startsWith(key.substring(0,key.length()-1))) || value.toString().equalsIgnoreCase(key)||value.toString().startsWith(key+", ")||value.toString().endsWith("/"+key));
  }
  AccessibilityNodeInfo find(AccessibilityNodeInfo node,String key) {
    if(node==null) return null;
    if((key.equals("editor") && node.isEditable())||matches(node.getContentDescription(),key)||matches(node.getText(),key)||matches(node.getViewIdResourceName(),key))return node;
    for(int i=0;i<node.getChildCount();i++){
      AccessibilityNodeInfo found=find(node.getChild(i),key); if(found!=null)return found;
    }
    return null;
  }
  void clearLauncherAlert(){
    AccessibilityNodeInfo active=ui.getRootInActiveWindow();
    if(find(active,"Pixel Launcher isn't responding")==null)return;
    AccessibilityNodeInfo close=find(active,"android:id/aerr_close");
    if(close!=null && close.performAction(AccessibilityNodeInfo.ACTION_CLICK))waitMs(1400);
  }
  boolean press(String... keys) {
    clearLauncherAlert();
    for(String key:keys){
      AccessibilityNodeInfo node=find(ui.getRootInActiveWindow(),key);
      if(node!=null){
        Rect bound=new Rect();node.getBoundsInScreen(bound);
        if(!bound.isEmpty() && bound.centerY() > 1){
          long now=SystemClock.uptimeMillis();
          MotionEvent down=MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, bound.centerX(), bound.centerY(), 0);
          MotionEvent up=MotionEvent.obtain(now, now+58, MotionEvent.ACTION_UP, bound.centerX(), bound.centerY(), 0);
          down.setSource(InputDevice.SOURCE_TOUCHSCREEN); up.setSource(InputDevice.SOURCE_TOUCHSCREEN);
          ui.injectInputEvent(down,true);waitMs(58);ui.injectInputEvent(up,true);down.recycle();up.recycle();
          android.util.Log.i("PassportTest","TAP "+key); waitMs(1150);return true;
        }
      }
      while(node!=null){
        if(node.isClickable() && node.performAction(AccessibilityNodeInfo.ACTION_CLICK)){
          android.util.Log.i("PassportTest","SELECT "+key);
          waitMs(1400); return true;
        }
        node=node.getParent();
      }
    }
    android.util.Log.w("PassportTest","NOT FOUND "+Arrays.toString(keys));return false;
  }
  void draft(){ enterText("editor","I can bring coffee."); }
  void enterText(String id,String text){
    press(id);
    AccessibilityNodeInfo editor=find(ui.getRootInActiveWindow(),id);
    if(editor==null)return;
    Bundle args=new Bundle(); args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,text);
    editor.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT,args); waitMs(800);
  }
  Rect visible(String key){
    AccessibilityNodeInfo el=find(ui.getRootInActiveWindow(),key); Rect rect=new Rect();
    if(el!=null)el.getBoundsInScreen(rect);return rect;
  }
  void slidePins(boolean left, String name) throws Exception {
    Rect row=visible("ProjectPins");
    if(row.isEmpty()){android.util.Log.w("PassportTest","NOT FOUND ProjectPins "+name);shot(name);return;}
    int a=row.left+row.width()/9,b=row.right-row.width()/9,y=row.centerY();
    int start=left?b:a,end=left?a:b;
    long t=SystemClock.uptimeMillis();
    move(t,MotionEvent.ACTION_DOWN,start,y);
    for(int i=1;i<=12;i++){ move(t,MotionEvent.ACTION_MOVE,start+(end-start)*i/12,y);waitMs(16); }
    move(t,MotionEvent.ACTION_UP,end,y);
    waitMs(700);shot(name);
    if(!visible("ProjectPanelDrawer").isEmpty()){android.util.Log.w("PassportTest","UNEXPECTED PANEL "+name);back();}
  }
  void dismissModal(){
    for(int i=0;i<4 && find(ui.getRootInActiveWindow(),"Close sheet")!=null;i++){back();waitMs(700);}
  }
  void runCases()throws Exception {
    shot("boot");go("settings");press("Layout-passportSplit","Split view");shot("choice");
    back();go("home");go("gruvbox");dpi(450);screen("1248x1972");waitMs(1000);shot("cover");
    screen("2000x1510");dpi(385);waitMs(1400);shot("home");
    press("SplitTab-Activity");waitMs(1000);shot("activity");
    press("SplitTab-ChatList");shot("home-again");
    if(press("HomeChat-chat/~zod/sibling0")){waitMs(950);shot("home-link");back();shot("home-back");}
    go("home");press("PassportChat-~zod/field-notes");waitMs(1750);shot("channel");
    slidePins(true,"scrolled");slidePins(false,"unscrolled");
    if(press("WorkspaceSearchButton")){shot("search");if(!visible("universalSearchInput").isEmpty()) enterText("universalSearchInput","trail");
      go("dismiss");shot("results");go("back");shot("from-search");}
    go("home");go("chat");press("ProjectPanelButton");shot("channel-menu");
    press("DismissChannelSidebar");shot("outside");
    swipe(.92,.54,.42,.54);shot("swipe-panel");press("CloseChannelSidebar");shot("closed-panel");
    press("ProjectPanelButton");if(press("ProjectPanelActivity")){shot("group-activity");go("back");shot("group-return");}
    if(!visible("ProjectPanelDrawer").isEmpty())back();
    go("home");go("chat");press("ProjectPanelButton");
    if(press("ProjectPanelChannel-Trail reports")){waitMs(950);shot("trail");press("ProjectPin-General");shot("main");}
    press("SplitThreadsButton");shot("threads");press("Done");
    press("CollapseInbox");shot("rail");press("ProjectPanelButton");shot("rail-menu");back();press("ExpandInbox");shot("inbox");
    go("home");press("HomeSearchTrigger");shot("global-search");go("back");
    go("home");press("PassportChat-~zod/field-notes");press("ProjectPanelButton");
    if(press("ProjectPanelSearch")){
      shot("sidebar-search");go("dismiss");press("HomeSearchTrigger");shot("from-scoped");
      go("back");shot("panel-after-search");
    }
    go("home");go("chat");press("ProjectPanelButton");press("PassportChat-~zod/reading");shot("other-group");
    press("WorkspaceSearchButton");shot("second-search");go("back");
    go("home");go("chat");press("ProjectPanelButton");back();shot("back-panel");
    go("home");go("chat");press("SplitThreadsButton");
    if(press("ThreadShortcut-*","Open thread")){
      waitMs(1300);shot("reply");enterText("MessageInput","Save a seat for me.");shot("typing");
      dpi(450);screen("1248x1972");waitMs(700);shot("folded");go("dismiss");shot("cover-reply");
      screen("2448x1848");waitMs(1100);shot("reply-reopened");
      back();shot("after-reply");
    }
    go("home");go("chat");dpi(320);screen("1200x1000");shot("compact");
    press("ProjectPanelButton");shot("compact-menu");
    screen("1198x1000");shot("narrow-menu");back();shot("narrow");
    screen("1200x1000");shot("wide-again");press("WorkspaceSearchButton");go("dismiss");shot("compact-search");go("back");
    go("home");go("chat");screen("780x1688");shot("phone");press("ProjectPanelButton");shot("phone-menu");back();
    screen("720x1340");shot("small");press("ProjectPanelButton");shot("small-menu");back();
    dpi(385);screen("2000x1510");
    go("home");go("light");go("gallery");shot("gallery");press("ProjectPanelButton");shot("gallery-menu");back();go("note");shot("notebook");press("ProjectPanelButton");shot("note-menu");back();
    go("home");go("chat");shot("light-chat");enterText("MessageInput","I can bring coffee.");go("dismiss");
    press("ProjectPanelButton");shot("with-draft");dpi(450);screen("1248x1972");shot("cover-menu");back();shot("closed");
    press("ProjectPanelButton");screen("2448x1848");shot("reopened-menu");swipe(.70,.45,.94,.45);shot("reopened");
    if(!visible("ProjectPanelDrawer").isEmpty())back();
    go("mockfold");shot("book");press("ProjectPanelButton");shot("book-menu");back();go("flat");
    go("home");go("dm");shot("dm");
    go("home");go("off");go("chat");press("ProjectPanelButton");shot("standard-menu");back();
    go("home");go("passportSplit");go("gruvbox");go("pinmode");press("SplitTab-PinnedTab1");shot("pinned-main");
    press("ProjectPin-Trail reports");shot("pinned-side");press("ProjectPanelButton");shot("pinned-menu");
    press("ProjectPanelChannel-General");waitMs(800);shot("pinned-return");
    dpi(360);screen("1820x880");waitMs(1000);shot("short");press("ProjectPanelButton");shot("short-menu");back();
    go("home");dpi(320);screen("1992x1740");font(1.7);waitMs(3000);
    go("passportSplit");go("gruvbox");go("home");shot("huge");go("chat");waitMs(1300);shot("huge-chat");
    press("ProjectPanelButton");shot("huge-menu");back();press("SplitThreadsButton");shot("huge-threads");press("Done");
  }
  @Override public void onStart(){
    Bundle result=new Bundle();
    try{
      Context target=getTargetContext();
      folder=new File(target.getExternalFilesDir(null),"passport");folder.mkdirs();
      ui=getUiAutomation();
      AccessibilityServiceInfoCompat.enable(ui);
      
      Intent start=target.getPackageManager().getLaunchIntentForPackage(target.getPackageName());
      start.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      root=startActivitySync(start);
      waitMs(14000);
      
      runCases();
      result.putString("stream","\nFinished passport test.\n");
      finish(Activity.RESULT_OK,result);
    }catch(Throwable problem){
      android.util.Log.e("PassportTest","Error",problem);
      result.putString("stream","\nError "+problem+"\n");
      finish(Activity.RESULT_CANCELED,result);
    }
  }
  static class AccessibilityServiceInfoCompat {
    static void enable(UiAutomation ui) {
      android.accessibilityservice.AccessibilityServiceInfo info=ui.getServiceInfo();
      info.flags |= android.accessibilityservice.AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS | android.accessibilityservice.AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS;
      ui.setServiceInfo(info);
    }
  }
}

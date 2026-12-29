@import Foundation;
@import UIKit;
@import XCTest;
@interface PassportScreens : XCTestCase
@end
@implementation PassportScreens
-(void)settle:(NSTimeInterval)time {
    [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:time]];
}
-(UIWindow *)active {
    for (UIScene *s in UIApplication.sharedApplication.connectedScenes)
        if([s isKindOfClass:UIWindowScene.class]) {
            for(UIWindow *w in ((UIWindowScene *)s).windows) if(w.isKeyWindow) return w;
        }
    return nil;
}
-(void)show:(NSString *)route {
    NSString *url=[@"io.tlon.groups.preview://" stringByAppendingString:route];
    [[NSNotificationCenter defaultCenter] postNotificationName:@"RCTOpenURLNotification" object:nil userInfo:@{@"url":url}];
    [self settle:5];
}
-(void)snap:(NSString *)name {
    [self settle:4];
    UIWindow *w=[self active];
    XCTAssertNotNil(w);
    if (!w) return;
    UIGraphicsImageRenderer *render=[[UIGraphicsImageRenderer alloc] initWithBounds:w.bounds];
    UIImage *image=[render imageWithActions:^(UIGraphicsImageRendererContext *ctx){[w drawViewHierarchyInRect:w.bounds afterScreenUpdates:YES];}];
    XCTAttachment *a=[XCTAttachment attachmentWithImage:image];
    a.lifetime=XCTAttachmentLifetimeKeepAlways;a.name=name;
    [self addAttachment:a];
    NSLog(@"PASSPORT_TEST %@ %@ %@",name,NSStringFromCGRect(w.bounds),NSStringFromUIEdgeInsets(w.safeAreaInsets));
}
-(UIView *)named:(NSString *)identifier within:(UIView *)v {
    if (!v || v.hidden || v.alpha < 0.01) return nil;
    if ([v.accessibilityIdentifier isEqualToString:identifier]) return v;
    for (UIView *subview in v.subviews.reverseObjectEnumerator) {
        UIView *found=[self named:identifier within:subview];
        if(found) return found;
    }
    return nil;
}
-(UIView<UITextInput> *)editorUnder:(UIView *)view {
    if (!view || view.hidden || view.alpha < 0.01) return nil;
    if (([view isKindOfClass:UITextView.class] && ((UITextView*)view).isEditable) ||
        [view isKindOfClass:UITextField.class]) return (UIView<UITextInput> *)view;
    for(UIView *subview in view.subviews.reverseObjectEnumerator){
        UIView<UITextInput> *match=[self editorUnder:subview];
        if(match) return match;
    }
    return nil;
}
-(UIView<UITextInput> *)editor {
    UIWindow *w=[self active];
    UIView *tagged=[self named:@"MessageInput" within:w];
    UIView<UITextInput> *input=[self editorUnder:tagged];
    return input ?: [self editorUnder:w];
}
-(void)check:(NSString *)shot editor:(UIView<UITextInput> *)original draft:(NSString *)draft page:(NSInteger)page {
    [self snap:shot];
    UIWindow *w=[self active];
    UIView<UITextInput> *editor=[self editor];
    XCTAssertNotNil(editor);
    if(!editor) return;
    XCTAssertTrue(original == editor, @"Editor changed at %@", shot);
    UITextRange *range=[editor textRangeFromPosition:editor.beginningOfDocument toPosition:editor.endOfDocument];
    NSString *value=[editor textInRange:range];
    XCTAssertEqualObjects(value,draft,@"Draft lost at %@",shot);
    CGRect field=[editor convertRect:editor.bounds toView:w];
    CGRect safe=UIEdgeInsetsInsetRect(w.bounds,w.safeAreaInsets);
    UIView *root=w.rootViewController.view;
    CGRect ime=[root convertRect:root.keyboardLayoutGuide.layoutFrame toView:w];
    NSLog(@"PASSPORT_EDITOR %@ retained=%d sameDraft=%d focus=%d frame=%@ keyboard=%@",shot,original==editor,[value isEqualToString:draft],editor.isFirstResponder,NSStringFromCGRect(field),NSStringFromCGRect(ime));
    XCTAssertGreaterThan(CGRectGetWidth(field),40.0);
    XCTAssertTrue(CGRectContainsRect(CGRectInset(safe,-2,-2),field),@"Field %@ outside %@ at %@",NSStringFromCGRect(field),NSStringFromCGRect(safe),shot);
    if(CGRectGetHeight(ime)>60 && CGRectGetMinY(ime)>0){
        XCTAssertLessThanOrEqual(CGRectGetMaxY(field),CGRectGetMinY(ime)+2.0);
    }
    UIView *send=[self named:@"MessageInputSendButton" within:w];
    if(send){
        CGRect target=[send convertRect:send.bounds toView:w];
        NSLog(@"PASSPORT_SEND %@ %@",shot,NSStringFromCGRect(target));
        XCTAssertTrue(CGRectContainsRect(CGRectInset(safe,-2,-2),target));
        if(CGRectGetHeight(ime)>60 && CGRectGetMinY(ime)>0) XCTAssertLessThanOrEqual(CGRectGetMaxY(target),CGRectGetMinY(ime)+2.0);
    }
    if (page == 1) XCTAssertGreaterThanOrEqual(CGRectGetMinX(field),CGRectGetMidX(w.bounds)+6.0);
    if (page == -1) XCTAssertLessThanOrEqual(CGRectGetMaxX(field),CGRectGetMidX(w.bounds)-6.0);
}
-(void)rotate:(UIInterfaceOrientationMask)orient {
    UIWindowScene *scene=[self active].windowScene;
    UIWindowSceneGeometryPreferencesIOS *request=[[UIWindowSceneGeometryPreferencesIOS alloc] initWithInterfaceOrientations:orient];
    [scene requestGeometryUpdateWithPreferences:request errorHandler:^(NSError *e){NSLog(@"PASSPORT_SCENE %@",e);}];
    [self settle:9];
}
-(UIBarButtonItem *)button:(NSString *)label inView:(UIView *)view {
    if (!view || view.hidden || view.alpha<0.01) return nil;
    if ([view isKindOfClass:UINavigationBar.class]) {
        UINavigationItem *current=((UINavigationBar *)view).topItem;
        for (UIBarButtonItem *item in current.rightBarButtonItems) {
            NSLog(@"PASSPORT_BUTTON %@ %@ %@",item.accessibilityLabel,item.title,NSStringFromSelector(item.action));
            if ([item.accessibilityLabel isEqualToString:label] && item.action && item.target && item.enabled) return item;
        }
    }
    for (UIView *subview in view.subviews.reverseObjectEnumerator) {
        UIBarButtonItem *match=[self button:label inView:subview];
        if (match) return match;
    }
    return nil;
}
-(BOOL)pressButton:(NSString *)label {
    UIBarButtonItem *item=[self button:label inView:[self active]];
    if(!item) {
      NSString *identifier=[label isEqualToString:@"Channels and library"]?@"ProjectPanelButton":[label isEqualToString:@"Workspace activity"]?@"ProjectPanelActivity":@"WorkspaceSearchButton";
      UIView *tag=[self named:identifier within:[self active]];
      if(!tag&&[identifier isEqualToString:@"WorkspaceSearchButton"])tag=[self named:@"ProjectPanelSearch" within:[self active]];
      if(tag&&[tag accessibilityActivate]){
        NSLog(@"PASSPORT_ACCESSIBLE %@",identifier);
        [self settle:5];
        return YES;
      }
    }
    XCTAssertNotNil(item,@"Expected native header action %@",label);
    if(!item) return NO;
    BOOL sent=[UIApplication.sharedApplication sendAction:item.action to:item.target from:item forEvent:nil];
    XCTAssertTrue(sent);
    [self settle:4];
    return sent;
}
-(void)sidebar:(NSString *)name {
    [self snap:name];
    UIWindow *w=[self active];
    UIView *panel=[self named:@"ProjectPanelDrawer" within:w];
    UIView *close=[self named:@"CloseChannelSidebar" within:w];
    UIView *outside=[self named:@"DismissChannelSidebar" within:w];
    XCTAssertNotNil(panel);XCTAssertNotNil(close);XCTAssertNotNil(outside);
    if(!panel || !close || !outside) return;
    CGRect bounds=[panel convertRect:panel.bounds toView:w];
    CGRect closeBounds=[close convertRect:close.bounds toView:w];
    CGRect backdrop=[outside convertRect:outside.bounds toView:w];
    CGRect safe=UIEdgeInsetsInsetRect(w.bounds,w.safeAreaInsets);
    NSLog(@"PASSPORT_PANEL %@ sidebar=%@ close=%@ outside=%@",name,NSStringFromCGRect(bounds),NSStringFromCGRect(closeBounds),NSStringFromCGRect(backdrop));
    XCTAssertLessThanOrEqual(CGRectGetWidth(bounds),336+w.safeAreaInsets.right+2);
    XCTAssertGreaterThanOrEqual(CGRectGetWidth(backdrop),54);
    XCTAssertEqualWithAccuracy(CGRectGetMaxX(backdrop),CGRectGetMinX(bounds),2);
    XCTAssertEqualWithAccuracy(CGRectGetMaxX(bounds),CGRectGetMaxX(w.bounds),2);
    XCTAssertTrue(CGRectContainsRect(CGRectInset(safe,-2,-2),closeBounds));
}
-(void)testComposer {
    [self settle:25];
    [self show:@"passportSplit"];
    [self snap:@"cover-inbox"];
    [self show:@"chat"];[self settle:5];[self snap:@"cover-chat"];
    UIView<UITextInput> *input=[self editor];
    XCTAssertNotNil(input);
    if(!input) return;
    NSString *draft=@"I can bring coffee.";
    [input becomeFirstResponder];
    [self settle:5];
    [input insertText:draft];
    [self settle:4];
    [self check:@"start" editor:input draft:draft page:0];
    [self rotate:UIInterfaceOrientationMaskLandscapeRight];
    [self check:@"landscape" editor:input draft:draft page:0];
    [self show:@"dismiss"];
    [self check:@"open" editor:input draft:draft page:0];
    [self show:@"mockfold"];
    [self check:@"book" editor:input draft:draft page:1];
    [self show:@"flat"];
    [self show:@"gruvbox"];
    [self check:@"dark" editor:input draft:draft page:0];
    [self rotate:UIInterfaceOrientationMaskPortrait];
    [self check:@"returned" editor:input draft:draft page:0];
    [self rotate:UIInterfaceOrientationMaskLandscapeLeft];
    [self check:@"opposite" editor:input draft:draft page:0];
    [self show:@"home"];[self snap:@"home"];
    XCTAssertNotNil([self named:@"SplitHome" within:[self active]]);
    XCTAssertNotNil([self named:@"HomeChat-chat/~zod/sibling0" within:[self active]]);
    [self show:@"activity"];[self snap:@"activity"];
    XCTAssertNotNil([self named:@"SplitInbox" within:[self active]]);
    [self show:@"home"];[self show:@"chat"];[self settle:4];
    if ([self pressButton:@"Search workspace"]) {
      [self snap:@"search"];
      XCTAssertNotNil([self named:@"universalSearchInput" within:[self active]]);
      UIView *field=[self named:@"universalSearchInput" within:[self active]];
      UIView<UITextInput> *search=[self editorUnder:field] ?: [self editorUnder:[self active]];
      XCTAssertNotNil(search);
      if(search){
        [search becomeFirstResponder];
        [self settle:2];
        [search insertText:@"trail"];
        [self settle:4];
        [self show:@"dismiss"];[self snap:@"results"];
        XCTAssertNotNil([self named:@"universalSearchResult" within:[self active]]);
        [self rotate:UIInterfaceOrientationMaskPortrait];
        [self snap:@"search-cover"];
        [self rotate:UIInterfaceOrientationMaskLandscapeLeft];
        [self snap:@"search-reopened"];
        XCTAssertNotNil([self named:@"universalSearchResult" within:[self active]]);
      }
      [self show:@"back"];[self snap:@"from-search"];
    }
    if ([self pressButton:@"Channels and library"]) {
      [self sidebar:@"channel-menu"];
      [self rotate:UIInterfaceOrientationMaskPortrait];
      [self sidebar:@"cover-menu"];
      [self rotate:UIInterfaceOrientationMaskLandscapeRight];
      [self sidebar:@"reopened-menu"];
      if ([self pressButton:@"Search workspace"]) {
        [self snap:@"panel-search"];
        XCTAssertNotNil([self named:@"universalSearchInput" within:[self active]]);
        XCTAssertNotNil([self named:@"SplitInbox" within:[self active]]);
        [self show:@"back"];[self sidebar:@"after-panel-search"];
      }
      if ([self pressButton:@"Workspace activity"]) {
        [self snap:@"workspace-activity"];[self show:@"back"];
        [self sidebar:@"back-menu"];
      }
    }
    [self show:@"home"];
    [self show:@"gallery"];[self snap:@"gallery"];
    [self show:@"home"];[self show:@"settings"];[self snap:@"settings"];
    [self show:@"home"];[self show:@"longtitles"];[self snap:@"long-home"];
    XCTAssertNotNil([self named:@"HomeChat-chat/~zod/sibling0" within:[self active]]);
    [self show:@"chat"];[self snap:@"long-chat"];
    [self rotate:UIInterfaceOrientationMaskPortrait];[self snap:@"long-portrait"];
    if ([self pressButton:@"Channels and library"]) [self sidebar:@"long-menu"];
}
@end

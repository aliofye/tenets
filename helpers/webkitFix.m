// WebKit never lets go of a scrolling panel that was scrolled with a mouse wheel: the timer it starts when the wheel stops
// (scheduleScrollendTimer) holds the panel, which holds the timer. Each panel left behind keeps everything it had drawn, so the
// window of one app grew past 1.5 GB in an afternoon. Panels scrolled on the page's own thread have no such timer, so this turns off
// AsyncOverflowScrolling in every web view made after it is loaded. The app's memory, after scrolling in the real window, shows whether WebKit still needs it.
#import <WebKit/WebKit.h>
#import <objc/runtime.h>

@interface WKPreferences (Private)
+ (NSArray *)_features;
- (void)_setEnabled:(BOOL)enabled forFeature:(id)feature;
@end

static id (*original)(id, SEL, NSRect, WKWebViewConfiguration *);

static id asyncOverflowScrolling(void) {
  if (![WKPreferences respondsToSelector:@selector(_features)]) return nil;
  if (![WKPreferences instancesRespondToSelector:@selector(_setEnabled:forFeature:)]) return nil;
  for (id feature in [WKPreferences _features])
    if ([[feature valueForKey:@"key"] isEqual:@"AsyncOverflowScrollingEnabled"]) return feature;
  return nil;
}

static id initialize(id self, SEL command, NSRect frame, WKWebViewConfiguration *configuration) {
  id feature = asyncOverflowScrolling();
  if (feature) [configuration.preferences _setEnabled:NO forFeature:feature];
  else NSLog(@"This WebKit has no AsyncOverflowScrolling setting, so the window may use more memory over time");
  return original(self, command, frame, configuration);
}

/// Applies the fix once; false when WebKit makes its web views some other way. Electrobun runs the app's code beside the main
/// thread, and WebKit ends an app that asks it anything from there: so this asks only the Objective-C runtime, and the
/// setting is looked up as a web view is made, which is on the main thread.
bool fixWebKit(void) {
  if (original) return true;
  Method method = class_getInstanceMethod(objc_getClass("WKWebView"), @selector(initWithFrame:configuration:));
  if (!method) return false;
  original = (void *)method_getImplementation(method);
  method_setImplementation(method, (IMP)initialize);
  return true;
}

// A hidden window with the web view Mac apps show their pages in, driven by macWindow.ts: it reads a command on each
// line, as JSON, and answers each with a line. It ends when there is nobody left to send one.
//   window [<a library to load first> <the function in it to call>]
import Cocoa
import WebKit

setvbuf(stdout, nil, _IOLBF, 0)
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
if CommandLine.arguments.count > 2 {
  let file = CommandLine.arguments[1], call = CommandLine.arguments[2]
  guard let library = dlopen(file, RTLD_NOW), let symbol = dlsym(library, call) else { fatalError("\(file) has no \(call) to call") }
  // From beside the main thread, as an app's own code runs: WebKit ends an app that asks it some things from there.
  let called = DispatchSemaphore(value: 0)
  Thread.detachNewThread {
    unsafeBitCast(symbol, to: (@convention(c) () -> Void).self)()
    called.signal()
  }
  called.wait()
}
let size = NSSize(width: 1440, height: 900)
let configuration = WKWebViewConfiguration()
configuration.websiteDataStore = .nonPersistent()
let view = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: configuration)
// Off the screen, WebKit would pause the page as it does a covered window's.
let detection = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if view.responds(to: detection) {
  unsafeBitCast(view.method(for: detection), to: (@convention(c) (AnyObject, Selector, Bool) -> Void).self)(view, detection, false)
}
let window = NSWindow(contentRect: NSRect(origin: NSPoint(x: -4000, y: -4000), size: size), styleMask: .borderless, backing: .buffered, defer: false)
window.contentView = view
window.orderBack(nil)

func say(_ answer: [String: Any]) {
  let line = try! JSONSerialization.data(withJSONObject: answer)
  print(String(data: line, encoding: .utf8)!)
}

/// A view with no event window reads the event's place as one in its own.
func wheel(_ left: Double, _ top: Double, _ lines: Double) {
  let event = CGEvent(scrollWheelEvent2Source: nil, units: .line, wheelCount: 1, wheel1: Int32(lines), wheel2: 0, wheel3: 0)!
  event.location = CGPoint(x: left, y: NSScreen.screens[0].frame.height - (size.height - top))
  view.scrollWheel(with: NSEvent(cgEvent: event)!)
}

func obey(_ command: [String: Any]) {
  if let address = command["open"] as? String {
    view.load(URLRequest(url: URL(string: address)!))
    say([:])
  } else if let script = command["ask"] as? String {
    view.evaluateJavaScript(script) { result, error in
      if let error { return say(["error": error.localizedDescription]) }
      say(["value": result ?? NSNull()])
    }
  } else if let place = command["wheel"] as? [String: Double] {
    wheel(place["left"]!, place["top"]!, place["lines"]!)
    say([:])
  } else {
    say(["value": view.value(forKey: "_webProcessIdentifier")!])
  }
}

Thread.detachNewThread {
  while let line = readLine() {
    let command = try! JSONSerialization.jsonObject(with: line.data(using: .utf8)!) as! [String: Any]
    DispatchQueue.main.async { obey(command) }
  }
  exit(0)
}
app.run()

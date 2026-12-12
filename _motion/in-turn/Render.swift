import ImageIO
import Foundation
import Metal
import CoreText

// A single-channel atlas keeps the captions and lettering on the objects in the same face.
let words = [
    "Let’s launch", "Friday.", "Actually…", "Make that", "Monday.", "Monday", "works.", "Noted.",
    "AI that", "keeps up.", "MAYA", "LEO", "MEETING AGENT", "JACK YANG", "MICROSOFT TEAMS AI",
    "F", "R", "I", "S", "A", "T", "U", "N", "M", "O", "MEETING NOTES", "Launch date"
]
let args = CommandLine.arguments
let showreel = args.contains("--showreel")
let gpu = MTLCreateSystemDefaultDevice()!
let queue = gpu.makeCommandQueue()!
let source = try String(contentsOfFile: showreel ? "../in-turn/studio.metal" : "studio.metal", encoding: .utf8)
let options = MTLCompileOptions()
if showreel { options.preprocessorMacros = ["SHOWREEL": NSNumber(value: 1)] }
let library = try gpu.makeLibrary(source: source, options: options)
func pipeline(_ name: String) throws -> MTLComputePipelineState {
    try gpu.makeComputePipelineState(function: library.makeFunction(name: name)!)
}
let trace = try pipeline("trace"), finish = try pipeline("finish")
func makeTexture(_ format: MTLPixelFormat, _ w: Int, _ h: Int) -> MTLTexture {
    let desc = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: format, width: w, height: h, mipmapped: false)
    desc.usage = [.shaderRead, .shaderWrite]
    return gpu.makeTexture(descriptor: desc)!
}

let atlasWidth = 2048, rowHeight = 256
let atlas = makeTexture(.r8Unorm, atlasWidth, words.count * rowHeight)
let fontURL = URL(fileURLWithPath: "../../assets/fonts/archivo-var.woff2")
let faces = CTFontManagerCreateFontDescriptorsFromURL(fontURL as CFURL) as! [CTFontDescriptor]
var ratios = [Float]()
for (i, word) in words.enumerated() {
    let ctx = CGContext(data: nil, width: atlasWidth, height: rowHeight, bitsPerComponent: 8,
                        bytesPerRow: atlasWidth, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
    let small = (10...14).contains(i) || i >= 25
    let font = CTFontCreateWithFontDescriptor(faces[small ? 6 : 8], 200, nil)
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: word, attributes: [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTKernAttributeName as String): small ? 12.0 : -7.0,
        NSAttributedString.Key(kCTForegroundColorFromContextAttributeName as String): true
    ]))
    let bounds = CTLineGetBoundsWithOptions(line, .useGlyphPathBounds)
    ratios.append(Float(bounds.width / bounds.height))
    ctx.setFillColor(gray: 1, alpha: 1)
    ctx.translateBy(x: 3, y: 3)
    ctx.scaleBy(x: CGFloat(atlasWidth - 6) / bounds.width, y: CGFloat(rowHeight - 6) / bounds.height)
    ctx.textPosition = CGPoint(x: -bounds.minX, y: -bounds.minY)
    CTLineDraw(line, ctx)
    atlas.replace(region: MTLRegionMake2D(0, i * rowHeight, atlasWidth, rowHeight), mipmapLevel: 0,
                  withBytes: ctx.data!, bytesPerRow: atlasWidth)
}

let preview = args.contains("--stills")
let width = preview ? 960 : 1920, height = width * 9 / 16
let surface = makeTexture(.rgba16Float, width, height)
let picture = makeTexture(.bgra8Unorm, width, height)
let bytes = width * height * 4
var pixels = Data(count: bytes)
let start = Date()
func render(_ seconds: Double) throws {
    let command = queue.makeCommandBuffer()!
    let encoder = command.makeComputeCommandEncoder()!
    var t = Float(seconds)
    encoder.setBytes(&t, length: 4, index: 0)
    encoder.setBytes(ratios, length: ratios.count * 4, index: 1)
    encoder.setTexture(surface, index: 0)
    encoder.setTexture(atlas, index: 1)
    encoder.setTexture(picture, index: 2)
    for pass in [trace, finish] {
        encoder.setComputePipelineState(pass)
        encoder.dispatchThreads(MTLSize(width: width, height: height, depth: 1),
                                threadsPerThreadgroup: MTLSize(width: 16, height: 8, depth: 1))
        if pass === trace { encoder.memoryBarrier(resources: [surface]) }
    }
    encoder.endEncoding()
    command.commit()
    command.waitUntilCompleted()
    if let error = command.error { throw error }
    pixels.withUnsafeMutableBytes { raw in
        picture.getBytes(raw.baseAddress!, bytesPerRow: width * 4, from: MTLRegionMake2D(0, 0, width, height), mipmapLevel: 0)
    }
}
if preview {
    let marks = args.dropFirst(2).compactMap { Double($0) }
    for mark in marks {
        try render(mark)
        let image = pixels.withUnsafeMutableBytes { raw in
            CGContext(data: raw.baseAddress!, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!.makeImage()!
        }
        let target = URL(fileURLWithPath: String(format: "out/%05.2f.png", mark))
        let dest = CGImageDestinationCreateWithURL(target as CFURL, "public.png" as CFString, 1, nil)!
        CGImageDestinationAddImage(dest, image, nil)
        precondition(CGImageDestinationFinalize(dest))
    }
} else {
    // The showreel uses only the waveform and helix, without In Turn's captions.
    let count = showreel ? 54 + 202 : 1200
    for i in 0..<count {
        try autoreleasepool {
            let time = showreel ? (i < 54 ? 2.34 + Double(i) / 60 : 16.55 + Double(i - 54) / 60) : Double(i) / 60
            try render(time)
            try FileHandle.standardOutput.write(contentsOf: pixels)
        }
        if i % 60 == 0 {
            let msg = String(format: "%d/%d   %.1f s\n", i, count, Date().timeIntervalSince(start))
            FileHandle.standardError.write(Data(msg.utf8))
        }
    }
}

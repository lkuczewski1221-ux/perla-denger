import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

struct CellOutput: Codable {
    let col: Int
    let row: Int
    let output: String
    let width: Int
    let height: Int
}

struct Job: Codable {
    let input: String
    let output: String?
    let mode: String // "sprite" | "tile" | "sheet"
    let width: Int?
    let height: Int?
    let cols: Int?
    let rows: Int?
    let cells: [CellOutput]?
}

guard CommandLine.arguments.count >= 2 else {
    fputs("Usage: swift process_sprites.swift manifest.json\n", stderr)
    exit(1)
}

let manifestURL = URL(fileURLWithPath: CommandLine.arguments[1])
let manifestData = try Data(contentsOf: manifestURL)
let jobs = try JSONDecoder().decode([Job].self, from: manifestData)

let colorSpace = CGColorSpaceCreateDeviceRGB()

func loadCGImage(path: String) -> CGImage? {
    let url = URL(fileURLWithPath: path)
    guard let src = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(src, 0, nil)
}

func savePNG(image: CGImage, path: String) -> Bool {
    let url = URL(fileURLWithPath: path)
    let dir = url.deletingLastPathComponent()
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    guard let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        return false
    }
    CGImageDestinationAddImage(dest, image, nil)
    return CGImageDestinationFinalize(dest)
}

func isMagentaOrBg(r: Int, g: Int, b: Int, bgR: Int, bgG: Int, bgB: Int) -> Bool {
    let dr = abs(r - bgR)
    let dg = abs(g - bgG)
    let db = abs(b - bgB)
    if dr + dg + db < 105 { return true }
    if r > 155 && b > 145 && g < 130 && (r - g) > 55 && (b - g) > 45 {
        return true
    }
    return false
}

func extractSprite(from cg: CGImage, outW: Int, outH: Int, outputPath: String) {
    let w = cg.width
    let h = cg.height
    let bpr = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bpr)

    guard let ctx = CGContext(
        data: &pixels,
        width: w,
        height: h,
        bitsPerComponent: 8,
        bytesPerRow: bpr,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return }

    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))

    // Sample corner pixel
    let bgR = Int(pixels[0])
    let bgG = Int(pixels[1])
    let bgB = Int(pixels[2])

    var removed = [Bool](repeating: false, count: w * h)
    var queue = [Int]()
    queue.reserveCapacity(w * h / 2)

    func trySeed(_ x: Int, _ y: Int) {
        let idx = y * w + x
        if removed[idx] { return }
        let o = idx * 4
        if isMagentaOrBg(r: Int(pixels[o]), g: Int(pixels[o + 1]), b: Int(pixels[o + 2]), bgR: bgR, bgG: bgG, bgB: bgB) {
            removed[idx] = true
            queue.append(idx)
        }
    }

    for x in 0..<w {
        trySeed(x, 0)
        trySeed(x, h - 1)
    }
    for y in 0..<h {
        trySeed(0, y)
        trySeed(w - 1, y)
    }

    var head = 0
    while head < queue.count {
        let idx = queue[head]
        head += 1
        let x = idx % w
        let y = idx / w
        if x > 0 { trySeed(x - 1, y) }
        if x + 1 < w { trySeed(x + 1, y) }
        if y > 0 { trySeed(x, y - 1) }
        if y + 1 < h { trySeed(x, y + 1) }
    }

    // Remove interior pure magenta holes (e.g., between spider legs or loops)
    for i in 0..<(w * h) {
        if !removed[i] {
            let o = i * 4
            let r = Int(pixels[o]), g = Int(pixels[o + 1]), b = Int(pixels[o + 2])
            if r > 195 && b > 185 && g < 95 && (r - g) > 115 && (b - g) > 105 {
                removed[i] = true
            }
        }
    }

    // Defringe 1px magenta edge spill
    for y in 0..<h {
        for x in 0..<w {
            let idx = y * w + x
            if removed[idx] { continue }
            let o = idx * 4
            let r = Int(pixels[o]), g = Int(pixels[o + 1]), b = Int(pixels[o + 2])
            if r > 135 && b > 130 && g < 120 && (r - g) > 35 && (b - g) > 30 {
                let touchesRemoved =
                    (x > 0 && removed[idx - 1]) ||
                    (x + 1 < w && removed[idx + 1]) ||
                    (y > 0 && removed[idx - w]) ||
                    (y + 1 < h && removed[idx + w])
                if touchesRemoved {
                    removed[idx] = true
                }
            }
        }
    }

    var minX = w, maxX = 0, minY = h, maxY = 0
    for y in 0..<h {
        for x in 0..<w {
            let idx = y * w + x
            let o = idx * 4
            if removed[idx] {
                pixels[o] = 0
                pixels[o + 1] = 0
                pixels[o + 2] = 0
                pixels[o + 3] = 0
            } else {
                if x < minX { minX = x }
                if x > maxX { maxX = x }
                if y < minY { minY = y }
                if y > maxY { maxY = y }
            }
        }
    }

    if minX >= maxX || minY >= maxY {
        fputs("WARNING: empty crop for \(outputPath)\n", stderr)
        return
    }

    guard let maskedCG = ctx.makeImage() else { return }
    let pad = 3
    let cx1 = max(0, minX - pad)
    let cy1 = max(0, minY - pad)
    let cx2 = min(w - 1, maxX + pad)
    let cy2 = min(h - 1, maxY + pad)
    let cropRect = CGRect(x: cx1, y: cy1, width: cx2 - cx1 + 1, height: cy2 - cy1 + 1)
    guard let cropped = maskedCG.cropping(to: cropRect) else { return }

    let scale = min(CGFloat(outW - 2) / CGFloat(cropped.width), CGFloat(outH - 2) / CGFloat(cropped.height))
    let drawW = CGFloat(cropped.width) * scale
    let drawH = CGFloat(cropped.height) * scale
    let drawX = (CGFloat(outW) - drawW) / 2.0
    let drawY = (CGFloat(outH) - drawH) / 2.0

    guard let outCtx = CGContext(
        data: nil,
        width: outW,
        height: outH,
        bitsPerComponent: 8,
        bytesPerRow: outW * 4,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return }
    outCtx.interpolationQuality = .medium
    outCtx.draw(cropped, in: CGRect(x: drawX, y: drawY, width: drawW, height: drawH))

    if let finalImg = outCtx.makeImage(), savePNG(image: finalImg, path: outputPath) {
        print("SPRITE OK: \(outputPath) (\(outW)x\(outH))")
    }
}

for job in jobs {
    guard let cg = loadCGImage(path: job.input) else {
        fputs("ERROR loading \(job.input)\n", stderr)
        continue
    }

    if job.mode == "tile", let outPath = job.output, let outW = job.width, let outH = job.height {
        let side = min(cg.width, cg.height)
        let cropRect = CGRect(x: (cg.width - side) / 2, y: (cg.height - side) / 2, width: side, height: side)
        guard let cropped = cg.cropping(to: cropRect) else { continue }
        guard let outCtx = CGContext(
            data: nil,
            width: outW,
            height: outH,
            bitsPerComponent: 8,
            bytesPerRow: outW * 4,
            space: colorSpace,
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { continue }
        outCtx.interpolationQuality = .medium
        outCtx.draw(cropped, in: CGRect(x: 0, y: 0, width: outW, height: outH))
        if let finalImg = outCtx.makeImage(), savePNG(image: finalImg, path: outPath) {
            print("TILE OK: \(outPath) (\(outW)x\(outH))")
        }
    } else if job.mode == "sprite", let outPath = job.output, let outW = job.width, let outH = job.height {
        extractSprite(from: cg, outW: outW, outH: outH, outputPath: outPath)
    } else if job.mode == "tile_pair", let cols = job.cols, let rows = job.rows, let cells = job.cells {
        let cellW = cg.width / cols
        let cellH = cg.height / rows
        for cell in cells {
            let rect = CGRect(x: cell.col * cellW, y: cell.row * cellH, width: cellW, height: cellH)
            if let sub = cg.cropping(to: rect) {
                let side = min(sub.width, sub.height)
                let sq = CGRect(x: (sub.width - side) / 2, y: (sub.height - side) / 2, width: side, height: side)
                guard let cropped = sub.cropping(to: sq) else { continue }
                guard let outCtx = CGContext(
                    data: nil,
                    width: cell.width,
                    height: cell.height,
                    bitsPerComponent: 8,
                    bytesPerRow: cell.width * 4,
                    space: colorSpace,
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
                ) else { continue }
                outCtx.interpolationQuality = .medium
                outCtx.draw(cropped, in: CGRect(x: 0, y: 0, width: cell.width, height: cell.height))
                if let finalImg = outCtx.makeImage(), savePNG(image: finalImg, path: cell.output) {
                    print("TILE OK: \(cell.output) (\(cell.width)x\(cell.height))")
                }
            }
        }
    } else if job.mode == "sheet", let cols = job.cols, let rows = job.rows, let cells = job.cells {
        let cellW = cg.width / cols
        let cellH = cg.height / rows
        for cell in cells {
            let rect = CGRect(x: cell.col * cellW, y: cell.row * cellH, width: cellW, height: cellH)
            if let sub = cg.cropping(to: rect) {
                extractSprite(from: sub, outW: cell.width, outH: cell.height, outputPath: cell.output)
            }
        }
    }
}

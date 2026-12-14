// swift-tools-version:5.10
import PackageDescription

let package = Package(
    name: "Sufler",
    platforms: [.macOS(.v14)],
    targets: [
        .target(name: "SuflerCore"),
        .executableTarget(name: "Sufler", dependencies: ["SuflerCore"]),
        .testTarget(name: "SuflerCoreTests", dependencies: ["SuflerCore"]),
    ]
)

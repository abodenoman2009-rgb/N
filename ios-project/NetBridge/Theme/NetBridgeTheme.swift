import SwiftUI

/// Premium Dark Navy + Blue/Cyan design tokens for NetBridge iOS.
enum NetBridgeTheme {
    static let navyCanvas = Color(red: 0.039, green: 0.075, blue: 0.145)      // #0A1325
    static let navyCard = Color(red: 0.067, green: 0.118, blue: 0.216)        // #111E37
    static let navyBorder = Color(red: 0.145, green: 0.227, blue: 0.365)      // #253A5D
    static let accentCyan = Color(red: 0.133, green: 0.827, blue: 0.933)      // #22D3EE
    static let accentBlue = Color(red: 0.231, green: 0.510, blue: 0.965)      // #3B82F6
    static let warningAmber = Color(red: 0.961, green: 0.620, blue: 0.043)    // #F59E0B
    static let onlineEmerald = Color(red: 0.063, green: 0.725, blue: 0.506)   // #10B981
    static let offlineRose = Color(red: 0.957, green: 0.247, blue: 0.369)     // #F43F5E

    static func canvasBackground(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? navyCanvas : Color(.systemGroupedBackground)
    }

    static func cardBackground(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? navyCard : Color(.secondarySystemGroupedBackground)
    }

    static func cardBorder(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? navyBorder : Color(.separator).opacity(0.35)
    }
}

struct NetBridgeCardModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme

    func body(content: Content) -> some View {
        content
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(NetBridgeTheme.cardBackground(for: colorScheme))
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .strokeBorder(NetBridgeTheme.cardBorder(for: colorScheme), lineWidth: 1)
            )
    }
}

extension View {
    func netBridgeCard() -> some View {
        modifier(NetBridgeCardModifier())
    }
}

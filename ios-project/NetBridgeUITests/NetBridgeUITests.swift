import XCTest

final class NetBridgeUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }

    func testAllFiveTabsNavigateCleanly() {
        XCTAssertTrue(app.tabBars.buttons["Dashboard"].exists)
        XCTAssertTrue(app.tabBars.buttons["Sources"].exists)
        XCTAssertTrue(app.tabBars.buttons["Devices"].exists)
        XCTAssertTrue(app.tabBars.buttons["Stats"].exists)
        XCTAssertTrue(app.tabBars.buttons["Settings"].exists)

        app.tabBars.buttons["Sources"].tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'Existing Wi-Fi'")).firstMatch.exists)

        app.tabBars.buttons["Devices"].tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'Registry'")).firstMatch.exists)

        app.tabBars.buttons["Stats"].tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'Path Stability'")).firstMatch.exists)

        app.tabBars.buttons["Settings"].tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'App Store'")).firstMatch.exists)
    }

    func testHotspotGuideSheetOpensFromDashboard() {
        app.buttons["Hotspot Setup & QR"].tap()
        XCTAssertTrue(app.staticTexts["Wi-Fi QR Code Sharing"].exists)
        app.buttons["Done"].tap()
    }
}

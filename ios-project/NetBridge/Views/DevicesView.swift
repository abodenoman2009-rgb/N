import SwiftData
import SwiftUI

struct DevicesView: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \RegisteredDevice.addedAt, order: .reverse)
    private var devices: [RegisteredDevice]

    let settings: SettingsManager
    let localization: LocalizationManager

    @State private var searchQuery = ""
    @State private var selectedCategory: DeviceCategory?
    @State private var showAddSheet = false
    @State private var showGuideDevice: RegisteredDevice?
    @State private var showQRSheet = false

    private var filteredDevices: [RegisteredDevice] {
        DeviceRegistry.filtered(devices, query: searchQuery, category: selectedCategory)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    // Honest API Boundary Card
                    VStack(alignment: .leading, spacing: 6) {
                        Label(localization.deviceDisclaimerTitle, systemImage: "info.circle.fill")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(NetBridgeTheme.accentCyan)
                        Text(localization.deviceDisclaimerBody)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    .netBridgeCard()

                    // Category filter pills
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            FilterButton(
                                title: localization.isArabic ? "الكل" : "All",
                                isSelected: selectedCategory == nil
                            ) {
                                selectedCategory = nil
                            }
                            ForEach(DeviceCategory.allCases) { category in
                                FilterButton(
                                    title: category.label(isArabic: localization.isArabic),
                                    isSelected: selectedCategory == category
                                ) {
                                    selectedCategory = category
                                }
                            }
                        }
                    }

                    if filteredDevices.isEmpty {
                        VStack(spacing: 10) {
                            Image(systemName: "iphone.and.arrow.forward")
                                .font(.largeTitle)
                                .foregroundStyle(.secondary)
                            Text(localization.isArabic ? "لا توجد أجهزة مسجلة بعد" : "No Registered Devices Yet")
                                .font(.headline)
                            Text(
                                localization.isArabic
                                    ? "أضف هواتف Android أو iPhone أو أجهزة Windows للوصول السريع إلى إرشادات الاتصال."
                                    : "Add Android, iPhone, Windows, or Mac devices for tailored Personal Hotspot connection guides."
                            )
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                        }
                        .padding(.vertical, 32)
                        .netBridgeCard()
                    } else {
                        ForEach(filteredDevices) { device in
                            HStack(spacing: 12) {
                                Image(systemName: device.category.systemImage)
                                    .font(.title3)
                                    .foregroundStyle(NetBridgeTheme.accentCyan)
                                    .frame(width: 36, height: 36)
                                    .background(NetBridgeTheme.accentCyan.opacity(0.14))
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                                VStack(alignment: .leading, spacing: 3) {
                                    Text(device.label)
                                        .font(.subheadline.weight(.semibold))
                                    Text(device.category.label(isArabic: localization.isArabic))
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                    if !device.notes.isEmpty {
                                        Text(device.notes)
                                            .font(.caption2)
                                            .foregroundStyle(.secondary)
                                    }
                                }

                                Spacer()

                                Button {
                                    showGuideDevice = device
                                } label: {
                                    Image(systemName: "book.pages")
                                        .foregroundStyle(NetBridgeTheme.accentBlue)
                                }
                                .buttonStyle(.borderless)
                                .accessibilityLabel(localization.isArabic ? "إرشادات الاتصال" : "Connection guide")

                                Button(role: .destructive) {
                                    DeviceRegistry.delete(device, in: modelContext)
                                } label: {
                                    Image(systemName: "trash")
                                        .foregroundStyle(NetBridgeTheme.offlineRose)
                                }
                                .buttonStyle(.borderless)
                            }
                            .netBridgeCard()
                        }
                    }

                    Button {
                        showQRSheet = true
                    } label: {
                        Label(localization.qrTitle, systemImage: "qrcode")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(NetBridgeTheme.accentBlue)
                }
                .padding(16)
            }
            .background(NetBridgeTheme.canvasBackground(for: colorScheme))
            .navigationTitle(localization.tabDevices)
            .searchable(text: $searchQuery)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showAddSheet = true
                    } label: {
                        Image(systemName: "plus")
                    }
                }
            }
            .sheet(isPresented: $showAddSheet) {
                AddDeviceSheet(localization: localization)
            }
            .sheet(item: $showGuideDevice) { device in
                DeviceConnectionGuideSheet(device: device, localization: localization)
            }
            .sheet(isPresented: $showQRSheet) {
                NavigationStack {
                    PersonalHotspotGuideView(settings: settings, localization: localization)
                        .toolbar {
                            ToolbarItem(placement: .confirmationAction) {
                                Button(localization.isArabic ? "تم" : "Done") { showQRSheet = false }
                            }
                        }
                }
            }
        }
    }
}

private struct FilterButton: View {
    let title: String
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.caption.weight(.medium))
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(isSelected ? NetBridgeTheme.accentCyan : Color.secondary.opacity(0.15))
                .foregroundStyle(isSelected ? NetBridgeTheme.navyCanvas : .primary)
                .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }
}

private struct AddDeviceSheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var modelContext
    let localization: LocalizationManager

    @State private var label = ""
    @State private var category: DeviceCategory = .android
    @State private var notes = ""

    var body: some View {
        NavigationStack {
            Form {
                TextField(localization.isArabic ? "اسم الجهاز (مثال: هاتف العمل)" : "Device name (e.g. Work Android)", text: $label)
                Picker(localization.isArabic ? "نوع الجهاز" : "Category", selection: $category) {
                    ForEach(DeviceCategory.allCases) { item in
                        Text(item.label(isArabic: localization.isArabic)).tag(item)
                    }
                }
                TextField(localization.isArabic ? "ملاحظات اختيارية" : "Optional notes", text: $notes)
            }
            .navigationTitle(localization.isArabic ? "إضافة جهاز" : "Add Device")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(localization.isArabic ? "إلغاء" : "Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(localization.isArabic ? "حفظ" : "Save") {
                        DeviceRegistry.addDevice(in: modelContext, label: label, category: category, notes: notes)
                        dismiss()
                    }
                    .disabled(label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}

private struct DeviceConnectionGuideSheet: View {
    @Environment(\.dismiss) private var dismiss
    let device: RegisteredDevice
    let localization: LocalizationManager

    var body: some View {
        NavigationStack {
            List {
                Section(device.category.label(isArabic: localization.isArabic)) {
                    ForEach(PersonalHotspotGuide.connectionGuide(for: device.category, isArabic: localization.isArabic)) { step in
                        VStack(alignment: .leading, spacing: 4) {
                            Text(step.title).font(.subheadline.weight(.semibold))
                            Text(step.detail).font(.caption).foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 4)
                    }
                }
            }
            .navigationTitle(device.label)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(localization.isArabic ? "تم" : "Done") { dismiss() }
                }
            }
        }
    }
}

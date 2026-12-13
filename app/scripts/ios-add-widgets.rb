#!/usr/bin/env ruby
# Adds the «VaibvetWidgets» WidgetKit extension to app/ios/App/App.xcodeproj and embeds it in the app.
# Safe to run again: does nothing if the target already exists.
#   ruby app/scripts/ios-add-widgets.rb
# Uses the xcodeproj gem that comes with CocoaPods.
require "xcodeproj"
Encoding.default_external = Encoding::UTF_8   # the project holds Cyrillic names

root = File.expand_path("../ios/App", __dir__)
proj_path = File.join(root, "App.xcodeproj")
project = Xcodeproj::Project.open(proj_path)
NAME = "VaibvetWidgets"

SOURCES = Dir.children(File.join(root, NAME)).select { |f| f.end_with?(".swift") }.sort


# The App Group the app shares with the widgets: the paper's news and the long texts for «Газета» and «Лонгріди»
# (vendor/vidzhet.js → Purr.widgetFeed → Novyny.swift). The same group as the watch (ios-add-watch.rb); signing is
# automatic, so Xcode adds it to the widgets' App ID on the first build. Returns what it changed.
GROUP = "group.ua.pp.minvaibvet.watch"
def widget_group(project, root, ext)
  changes = []
  file = "#{NAME}/#{NAME}.entitlements"
  path = File.join(root, file)
  unless File.exist?(path)
    File.write(path, <<~PLIST)
      <?xml version="1.0" encoding="UTF-8"?>
      <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
      <plist version="1.0">
      <dict>
      </dict>
      </plist>
    PLIST
    changes << file
  end
  app_file = File.join(root, "App/App.entitlements")
  [path, app_file].each do |f|
    next unless File.exist?(f)
    text = File.read(f)
    next if text.include?(GROUP)
    entry = "\t<key>com.apple.security.application-groups</key>\n\t<array>\n\t\t<string>#{GROUP}</string>\n\t</array>\n"
    File.write(f, text.sub(%r{</dict>\s*</plist>\s*\z}) { "#{entry}</dict>\n</plist>\n" })
    changes << "#{GROUP} in #{File.basename(f)}"
  end
  group = project.main_group.find_subpath(NAME, false)
  unless group.files.any? { |r| r.path.to_s == "#{NAME}.entitlements" }
    group.new_reference("#{NAME}.entitlements")
    changes << "#{NAME}.entitlements reference"
  end
  ext.build_configurations.each do |c|
    next if c.build_settings["CODE_SIGN_ENTITLEMENTS"] == file
    c.build_settings["CODE_SIGN_ENTITLEMENTS"] = file
    changes << "entitlements (#{c.name})"
  end
  changes
end

existing = project.targets.find { |t| t.name == NAME }
if existing
  # the target is there: make sure every .swift file of the folder is compiled (new games get added here)
  group = project.main_group.find_subpath(NAME, false)
  have = existing.source_build_phase.files_references.map { |r| r && File.basename(r.path.to_s) }
  added = (SOURCES - have).each { |f| existing.add_file_references([group.new_reference(f)]) }
  added += widget_group(project, root, existing)
  project.save if added.any?
  puts "#{NAME}: already in the project" + (added.any? ? ", added #{added.join(", ")}" : "")
  exit 0
end

app = project.targets.find { |t| t.name == "App" } or abort("App target not found")
team = app.build_configurations.map { |c| c.build_settings["DEVELOPMENT_TEAM"] }.compact.first

ext = project.new_target(:app_extension, NAME, :ios, "17.0", nil, :swift)
group = project.main_group.find_subpath(NAME, true)
group.set_source_tree("<group>")
group.set_path(NAME)
SOURCES.each { |f| ext.add_file_references([group.new_reference(f)]) }
group.new_reference("Info.plist")

ext.build_configurations.each do |c|
  s = c.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "ua.pp.minvaibvet.widgets"
  s["PRODUCT_NAME"] = "$(TARGET_NAME)"
  s["INFOPLIST_FILE"] = "#{NAME}/Info.plist"
  s["IPHONEOS_DEPLOYMENT_TARGET"] = "17.0"
  s["SWIFT_VERSION"] = "5.0"
  s["TARGETED_DEVICE_FAMILY"] = "1,2"
  s["MARKETING_VERSION"] = "1.0"
  s["CURRENT_PROJECT_VERSION"] = "1"
  s["CODE_SIGN_STYLE"] = "Automatic"
  s["DEVELOPMENT_TEAM"] = team if team
  s["SKIP_INSTALL"] = "YES"
  s["GENERATE_INFOPLIST_FILE"] = "NO"
  s["LD_RUNPATH_SEARCH_PATHS"] = ["$(inherited)", "@executable_path/Frameworks", "@executable_path/../../Frameworks"]
  s["APPLICATION_EXTENSION_API_ONLY"] = "YES"
end
%w[WidgetKit SwiftUI AppIntents].each do |fw|
  ext.frameworks_build_phase.add_file_reference(project.frameworks_group.new_file("System/Library/Frameworks/#{fw}.framework", :sdk_root), true)
end

app.add_dependency(ext)
embed = app.copy_files_build_phases.find { |p| p.name == "Embed Foundation Extensions" } || app.new_copy_files_build_phase("Embed Foundation Extensions")
embed.symbol_dst_subfolder_spec = :plug_ins
bf = embed.add_file_reference(ext.product_reference, true)
bf.settings = { "ATTRIBUTES" => ["RemoveHeadersOnCopy"] }
widget_group(project, root, ext)

project.save
puts "#{NAME}: added (bundle id ua.pp.minvaibvet.widgets, iOS 17+), embedded in App"

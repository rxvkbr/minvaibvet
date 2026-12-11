#!/usr/bin/env ruby
# Adds the Apple Watch app to app/ios/App/App.xcodeproj:
#   VaibvetWatch         the watch app (watchOS 10+, ua.pp.minvaibvet.watchkitapp), embedded in App
#   VaibvetWatchWidgets  its complications (WidgetKit), embedded in VaibvetWatch
# with the App Group both of them read the phone's day from (group.ua.pp.minvaibvet.watch),
# and App/WatchLink.swift (the phone's end of the radio remote) to the App target.
# Safe to run again: adds only what is missing, including new .swift files in the two folders.
#   ruby app/scripts/ios-add-watch.rb
# Uses the xcodeproj gem that comes with CocoaPods.
require "xcodeproj"
Encoding.default_external = Encoding::UTF_8   # the project holds Cyrillic names

root = File.expand_path("../ios/App", __dir__)
project = Xcodeproj::Project.open(File.join(root, "App.xcodeproj"))
WATCH = "VaibvetWatch"
COMPL = "VaibvetWatchWidgets"
APP_ID = "ua.pp.minvaibvet"
WATCH_OS = "10.0"

app = project.targets.find { |t| t.name == "App" } or abort("App target not found")
team = app.build_configurations.map { |c| c.build_settings["DEVELOPMENT_TEAM"] }.compact.first
version = app.build_configurations.map { |c| c.build_settings["MARKETING_VERSION"] }.compact.first || "1.0"
changes = []

def group_for(project, name)
  g = project.main_group.find_subpath(name, true)
  g.set_source_tree("<group>")
  g.set_path(name)
  g
end

def ref_in(group, path)
  group.files.find { |f| f.path == path } || group.new_reference(path)
end

# Compile every .swift of `folders` (and `extra` files) in `target`; returns the names it added.
def sync_sources(project, target, folders, extra = [])
  have = target.source_build_phase.files_references.compact.map { |r| r.real_path.to_s }
  added = []
  (folders.flat_map { |f| Dir.children(File.join(project.project_dir, f)).select { |n| n.end_with?(".swift") }.sort.map { |n| [f, n] } } + extra).each do |folder, name|
    next if have.include?(File.join(project.project_dir, folder, name))
    target.add_file_references([ref_in(group_for(project, folder), name)])
    added << "#{folder}/#{name}"
  end
  added
end

# new_target links Foundation from the exact SDK on the machine that ran the script (WatchOS26.0.sdk…): drop it,
# Swift links Foundation by itself, and the project should not name one Xcode's SDK.
def drop_sdk_foundation(target)
  target.frameworks_build_phase.files.select { |f| f.file_ref && f.file_ref.path.to_s.include?("Foundation.framework") }.each do |f|
    ref = f.file_ref
    f.remove_from_project
    ref.remove_from_project if ref.build_files.empty?
  end
  target.project.frameworks_group.groups.select { |g| g.name == "watchOS" && g.children.empty? }.each(&:remove_from_project)
end

def common(s, team, version)
  s["SWIFT_VERSION"] = "5.0"
  s["MARKETING_VERSION"] = version
  s["CURRENT_PROJECT_VERSION"] = "1"
  s["CODE_SIGN_STYLE"] = "Automatic"
  s["DEVELOPMENT_TEAM"] = team if team
  s["SDKROOT"] = "watchos"
  s["WATCHOS_DEPLOYMENT_TARGET"] = WATCH_OS
  s["TARGETED_DEVICE_FAMILY"] = "4"
  s["SKIP_INSTALL"] = "YES"
  s["GENERATE_INFOPLIST_FILE"] = "YES"
  s["INFOPLIST_KEY_CFBundleDisplayName"] = "Вайбкет FM"
  s["SUPPORTED_PLATFORMS"] = "watchos watchsimulator"
end

# --- the complications extension -------------------------------------------------------------
compl = project.targets.find { |t| t.name == COMPL }
unless compl
  compl = project.new_target(:app_extension, COMPL, :watchos, WATCH_OS, nil, :swift)
  group_for(project, COMPL).new_reference("Info.plist")
  compl.build_configurations.each do |c|
    s = c.build_settings
    common(s, team, version)
    s["PRODUCT_BUNDLE_IDENTIFIER"] = "#{APP_ID}.watchkitapp.complications"
    s["PRODUCT_NAME"] = "$(TARGET_NAME)"
    s["INFOPLIST_FILE"] = "#{COMPL}/Info.plist"
    s["LD_RUNPATH_SEARCH_PATHS"] = ["$(inherited)", "@executable_path/Frameworks", "@executable_path/../../Frameworks"]
    s["APPLICATION_EXTENSION_API_ONLY"] = "YES"
  end
  drop_sdk_foundation(compl)
  %w[WidgetKit SwiftUI].each do |fw|
    compl.frameworks_build_phase.add_file_reference(project.frameworks_group.new_file("System/Library/Frameworks/#{fw}.framework", :sdk_root), true)
  end
  changes << "#{COMPL} target"
end
changes += sync_sources(project, compl, [COMPL], [[WATCH, "Shared.swift"], ["VaibvetWidgets", "Strings.swift"]])

# --- the watch app -----------------------------------------------------------------------------
watch = project.targets.find { |t| t.name == WATCH }
unless watch
  watch = project.new_target(:application, WATCH, :watchos, WATCH_OS, nil, :swift)
  drop_sdk_foundation(watch)
  watch.resources_build_phase.add_file_reference(ref_in(group_for(project, WATCH), "Assets.xcassets"))
  watch.build_configurations.each do |c|
    s = c.build_settings
    common(s, team, version)
    s["PRODUCT_BUNDLE_IDENTIFIER"] = "#{APP_ID}.watchkitapp"
    s["PRODUCT_NAME"] = "$(TARGET_NAME)"   # the name on the watch is INFOPLIST_KEY_CFBundleDisplayName
    s["INFOPLIST_KEY_WKCompanionAppBundleIdentifier"] = APP_ID
    s["INFOPLIST_KEY_WKRunsIndependentlyOfCompanionApp"] = "NO"
    s["INFOPLIST_KEY_UISupportedInterfaceOrientations"] = "UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown"
    s["ASSETCATALOG_COMPILER_APPICON_NAME"] = "AppIcon"
    s.delete("ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME")
    s["LD_RUNPATH_SEARCH_PATHS"] = ["$(inherited)", "@executable_path/Frameworks"]
    s["ENABLE_PREVIEWS"] = "YES"
  end
  # the complications ride inside the watch app
  watch.add_dependency(compl)
  embed = watch.new_copy_files_build_phase("Embed Foundation Extensions")
  embed.symbol_dst_subfolder_spec = :plug_ins
  embed.add_file_reference(compl.product_reference, true).settings = { "ATTRIBUTES" => ["RemoveHeadersOnCopy"] }
  changes << "#{WATCH} target"
end
changes += sync_sources(project, watch, [WATCH], [["VaibvetWidgets", "Strings.swift"]])

# --- the App Group the watch app and its complications share: the day from the phone (Day.load()) -----------
# Signing is automatic, so Xcode registers the group and adds it to both App IDs on the first build.
GROUP = "group.#{APP_ID}.watch"
{ WATCH => watch, COMPL => compl }.each do |folder, target|
  file = "#{folder}/#{folder}.entitlements"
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
  text = File.read(path)
  unless text.include?(GROUP)
    entry = "\t<key>com.apple.security.application-groups</key>\n\t<array>\n\t\t<string>#{GROUP}</string>\n\t</array>\n"
    File.write(path, text.sub(%r{</dict>\s*</plist>\s*\z}) { "#{entry}</dict>\n</plist>\n" })
    changes << "#{GROUP} in #{file}"
  end
  ref_in(group_for(project, folder), "#{folder}.entitlements")
  target.build_configurations.each do |c|
    next if c.build_settings["CODE_SIGN_ENTITLEMENTS"] == file
    c.build_settings["CODE_SIGN_ENTITLEMENTS"] = file
    changes << "#{target.name} entitlements (#{c.name})"
  end
end

# --- the iPhone app carries the watch app, and the phone's end of the remote ---------------------
unless app.dependencies.any? { |d| d.target == watch }
  app.add_dependency(watch)
  embed = app.copy_files_build_phases.find { |p| p.name == "Embed Watch Content" } || app.new_copy_files_build_phase("Embed Watch Content")
  embed.dst_subfolder_spec = "16"   # products directory
  embed.dst_path = "$(CONTENTS_FOLDER_PATH)/Watch"
  embed.add_file_reference(watch.product_reference, true).settings = { "ATTRIBUTES" => ["RemoveHeadersOnCopy"] }
  changes << "embedded in App"
end
app_group = project.main_group.find_subpath("App", false) or abort("App group not found")
unless app.source_build_phase.files_references.compact.any? { |r| File.basename(r.path.to_s) == "WatchLink.swift" }
  app.add_file_references([ref_in(app_group, "WatchLink.swift")])
  changes << "App/WatchLink.swift"
end

if changes.empty?
  puts "#{WATCH}: already in the project"
else
  project.save
  puts "#{WATCH}: added #{changes.join(", ")}"
end

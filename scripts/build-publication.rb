# Build the actual Jekyll output locally; this script never publishes or uses Git.
require "jekyll"
require "json"
require "digest"
require "fileutils"
require "open3"

abort "Use Jekyll 3.10.0, matching the inspected GitHub Pages build" unless Jekyll::VERSION == "3.10.0"
root = File.realpath(ENV.fetch("KGL_SOURCE_DIR", File.expand_path("..", __dir__)))
abort "Missing real repository configuration" unless File.file?(File.join(root, "_config.yml"))
destination = File.join(root, "_site")
abort "Unexpected output directory" unless File.expand_path(destination) == File.join(root, "_site")
ENV["JEKYLL_ENV"] = "production"
config = Jekyll.configuration("source" => root, "destination" => destination,
                              "safe" => true, "incremental" => false)
Jekyll::Site.new(config).process
files = Dir.glob(File.join(destination, "**", "*"), File::FNM_DOTMATCH).select { |f| File.file?(f) }.sort
sha, status = Open3.capture2("git", "-C", root, "rev-parse", "HEAD")
report = {
  "engine" => "Jekyll", "jekyll" => Jekyll::VERSION, "ruby" => RUBY_DESCRIPTION,
  "liquid" => Liquid::VERSION, "environment" => ENV["JEKYLL_ENV"],
  "sourceSha" => status.success? ? sha.strip : ENV["KGL_SOURCE_SHA"],
  "configSha256" => Digest::SHA256.file(File.join(root, "_config.yml")).hexdigest,
  "safe" => config["safe"], "incremental" => config["incremental"],
  "gems" => Gem.loaded_specs.transform_values { |g| g.version.to_s },
  "files" => files.to_h { |f| [f.delete_prefix(destination + "/"), Digest::SHA256.file(f).hexdigest] },
  "htmlPages" => files.count { |f| f.end_with?(".html") }, "deployment" => false
}
report_path = ENV.fetch("KGL_BUILD_REPORT", File.join(root, "_reports", "ninja-canada-expansion-v2-1", "jekyll-build.json"))
abort "Build report must remain outside the public artifact" if File.expand_path(report_path).start_with?(destination + "/")
FileUtils.mkdir_p(File.dirname(report_path))
File.write(report_path, JSON.pretty_generate(report) + "\n")
puts "Built Jekyll #{Jekyll::VERSION} publication artifact: #{destination}"

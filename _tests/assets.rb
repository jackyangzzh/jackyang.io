require "nokogiri"
require "uri"
require "zlib"

# Check the production files so this also catches missing bundles.
layouts = {
  "index.html" => [".signal__stage", "home.js"],
  "projects/index.html" => [".prow__link", "projects.js"],
  "projects/holos/index.html" => [".cs__hero", "project.js"],
  "writing/index.html" => [".writing__empty"],
  "404.html" => [".lost__title"],
  "NOTICE/index.html" => [".page__title"]
}

layouts.each do |path, (marker, script)|
  html = File.read(File.join("_site", path))
  page = Nokogiri::HTML5(html)
  css = page.css("style").map(&:text).join
  found = layouts.values.map(&:first).select { |selector| css.include?(selector) }
  raise "#{path} has unexpected layout styles: #{found}" unless found == [marker]

  sources = page.css("script[src]").map { |tag| URI(tag["src"]).path }
  expected = ["site.js", script].compact.map { |name| "/assets/js/#{name}" }
  raise "#{path} has unexpected scripts: #{sources}" unless sources == expected

  bundles = sources.map { |src| File.read(File.join("_site", src)) }
  bytes = [html, *bundles].sum { |file| Zlib.gzip(file).bytesize }
  puts "#{path}: #{bytes} bytes of gzipped HTML and JavaScript"
end

projects = Nokogiri::HTML5(File.read("_site/projects/index.html")).css(".prow__link")
raise "Projects index has no case studies" if projects.empty?
projects.each do |link|
  file = File.join("_site", link["href"], "index.html")
  page = Nokogiri::HTML5(File.read(file))
  target = page.at_css(".cs__highlight")&.[]("href")
  raise "Missing highlight or evidence in #{file}" unless target&.start_with?("#") && page.css(".prose #{target}").one?
end

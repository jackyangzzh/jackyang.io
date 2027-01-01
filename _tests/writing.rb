require "jekyll"
require "json"
require "nokogiri"
require "tmpdir"
require_relative "../_plugins/medium-posts"

title = "Using the <details> element & its summary"
url = "https://medium.com/@example/details-element"
feed = <<~XML
  <rss version="2.0"><channel>
    <item>
      <title>Using the &lt;details&gt; element &amp; its summary</title>
      <link>#{url}?source=rss</link>
      <pubDate>Wed, 09 Dec 2026 12:00:00 GMT</pubDate>
      <description><![CDATA[<p>R&amp;D notes.<br>Next line.</p><img src="http://example.com/image.png">]]></description>
    </item>
    <item>
      <title>Insecure feed link</title>
      <link>http://example.com/essay</link>
      <pubDate>Wed, 09 Dec 2026 11:00:00 GMT</pubDate>
    </item>
  </channel></rss>
XML

def verify_archive(site, expected_urls, title: nil)
  writing = Nokogiri::HTML5(File.read(File.join(site, "writing/index.html")))
  rows = writing.css(".post__link")
  urls = rows.map { |row| row["href"] }
  raise "Writing archive has missing or duplicate posts" unless urls.sort == expected_urls.uniq.sort

  not_found = Nokogiri::HTML5(File.read(File.join(site, "404.html")))
  search = writing.css('.cmdk [data-keys^="Writing"]')
  raise "A post title became markup in the command menu" if search.any? { |row| row.at_css("span").element_children.any? }
  raise "Command menu is missing archive posts" unless search.map { |row| row["href"] } == urls
  json = not_found.at_css("[data-lost-pages]").text
  raise "Search data contains a raw HTML delimiter" if json.include?("<")
  suggestions = JSON.parse(json)
  missing_suggestions = urls - suggestions.map { |_, url| url }
  raise "404 search is missing archive posts" unless missing_suggestions.empty?
  if title && (search.none? { |row| row.at_css("span").text == title } || suggestions.none? { |name,| name == title })
    raise "Search indexes changed the post title"
  end
  rows
end

archive = "_data/medium_posts_cache.json"
cache_urls = JSON.parse(File.read(archive)).map { |post| post.fetch("url") }
verify_archive("_site", cache_urls)

Dir.mktmpdir("portfolio-writing-") do |destination|
  path = File.join(destination, "archive.json")
  FileUtils.cp(archive, path)
  importer = Jekyll::MediumPostsGenerator.new
  importer.define_singleton_method(:fetch_feed) { |_url| feed || raise("offline feed fixture") }
  importer.refresh(path, "example")
  feed = feed.sub(url, "#{url}-new")
  importer.refresh(path, "example")
  saved = File.read(path)
  importer.refresh(path, "example")
  raise "Refreshing the same feed reordered same-day posts" unless File.read(path) == saved
  feed = nil
  begin
    importer.refresh(path, "example")
    raise "Offline refresh unexpectedly succeeded"
  rescue RuntimeError => e
    raise unless e.message == "offline feed fixture"
  end
  raise "Failed refresh changed the archive" unless File.read(path) == saved

  site = Jekyll::Site.new(Jekyll.configuration("destination" => destination, "quiet" => true))
  site.read
  site.data["medium_posts_cache"] = JSON.parse(saved)
  site.generate
  site.render
  site.pages.each { |page| page.write(destination) if %w[/writing/ /404.html].include?(page.url) }
  rows = verify_archive(destination, [url, "#{url}-new"] + cache_urls, title: title)
  post = rows.find { |row| row["href"] == url }
  raise "Post title changed when rendered as text" unless post.at_css(".post__title").text == title
  raise "Post excerpt lost text or spacing" unless post.at_css(".post__excerpt").text == "R&D notes. Next line."
  raise "Insecure thumbnail was rendered" if post.at_css("img")
end

puts "Writing archive, both search indexes, and offline refresh protection passed."

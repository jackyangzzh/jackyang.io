require "jekyll"
require "json"
require "tempfile"
require "nokogiri"
require "open3"
require "date"
require "uri"

module Jekyll
  class MediumPostsGenerator < Generator
    safe true
    priority :low

    def generate(site)
      site.data["medium_posts"] = merge_posts(site.data.fetch("medium_posts_cache"))
    end

    def refresh(path, username)
      cached = JSON.parse(File.read(path))
      feed = Nokogiri::XML(fetch_feed("https://medium.com/feed/@#{username}"))
      feed.remove_namespaces!
      fetched = feed.xpath("//item").filter_map { |item| normalize_post(build_post(item)) }
      raise "No valid posts in Medium feed" if fetched.empty?

      # Medium returns only ten posts. Keep the older archive and its edited excerpts.
      posts = merge_posts(cached, fetched)
      Tempfile.create(["medium", ".json"], File.dirname(path)) do |file|
        file.write(JSON.pretty_generate(posts))
        file.close
        File.rename(file.path, path)
      end
    end

    private

    def merge_posts(cached, fetched = [])
      posts = cached.map { |post| normalize_post(post) || raise("Invalid archive post") }
      (posts + fetched).uniq { |post| post.fetch("url") }
        .sort_by { |post| [post.fetch("date"), post.fetch("url")] }.reverse
    end

    def normalize_post(post)
      return unless post.is_a?(Hash)

      title = post["title"].to_s.strip
      url = https_url(post["url"])
      return if title.empty? || !url

      url.query = url.fragment = nil
      # Feed dates are RFC 822; cached dates are ISO. Normalize both to UTC for sorting.
      post.merge(
        "title" => title,
        "url" => url.to_s,
        "date" => DateTime.parse(post["date"].to_s).new_offset(0).to_date.iso8601,
        "thumbnail" => https_url(post["thumbnail"])&.to_s
      )
    rescue ArgumentError
      nil
    end

    def https_url(value)
      url = URI.parse(value.to_s.strip).normalize
      url if url.is_a?(URI::HTTPS) && !url.host.to_s.empty? && !url.userinfo
    rescue URI::Error
      nil
    end

    def build_post(item)
      content_html = item.at_xpath("encoded")&.text.to_s
      content_html = item.at_xpath("description")&.text.to_s if content_html.empty?
      html = Nokogiri::HTML.fragment(content_html)
      html.css("br").each { |br| br.replace(" ") }
      description = html.css("p").map(&:text).join(" ")
      description = html.text if description.empty?

      {
        "title"       => item.at_xpath("title")&.text.to_s,
        "url"         => item.at_xpath("link")&.text.to_s,
        "date"        => item.at_xpath("pubDate")&.text.to_s,
        "thumbnail"   => html.at_css("img")&.[]("src"),
        "description" => description.split.first(40).join(" ")
      }
    end

    # Use curl directly: macOS/Linux ship with a working CA bundle, while Ruby's
    # OpenSSL on some macOS setups fails CRL checks against Medium's CDN.
    def fetch_feed(url)
      stdout, stderr, status = Open3.capture3(
        "curl",
        "-fsSL",
        "--connect-timeout",
        "5",
        "--max-time",
        "15",
        "-A",
        "Jekyll Medium Posts Generator",
        url,
      )

      raise "curl feed request failed: #{stderr.strip}" unless status.success?

      stdout
    end
  end
end

if $PROGRAM_NAME == __FILE__
  config = Jekyll.configuration({})
  Jekyll::MediumPostsGenerator.new.refresh("_data/medium_posts_cache.json", config.fetch("medium_username"))
end

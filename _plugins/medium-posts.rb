require "nokogiri"
require "open3"
require "date"
require "uri"

module Jekyll
  class MediumPostsGenerator < Generator
    safe true
    priority :low

    def generate(site)
      cached_posts = Array(site.data["medium_posts_cache"]).filter_map { |post| normalize_post(post) }
      site.data["medium_posts"] = merge_posts(cached_posts)

      feed = Nokogiri::XML(fetch_feed("https://medium.com/feed/@#{site.config["medium_username"]}"))
      feed.remove_namespaces!
      items = feed.xpath("//item")

      Jekyll.logger.info  "MediumPosts:", "got #{items.size} items"

      fetched_posts = items.filter_map { |item| normalize_post(build_post(item)) }

      if fetched_posts.empty?
        message = if cached_posts.empty?
                    "parsed 0 items and no cached posts are available."
                  else
                    "parsed 0 items; using #{cached_posts.size} cached posts."
                  end
        return Jekyll.logger.warn("MediumPosts:", message)
      end

      # Medium's feed stops at the 10 newest posts. The cache still holds
      # older ones, so fill in behind the live posts from it (the feed wins
      # on any post both have) to keep the archive deeper than the feed.
      site.data["medium_posts"] = merge_posts(fetched_posts + cached_posts)
    rescue => e
      if cached_posts&.any?
        Jekyll.logger.warn "MediumPosts:", "failed to fetch or parse (#{e.message}); using #{cached_posts.size} cached posts."
      else
        site.data["medium_posts"] = []
        Jekyll.logger.error "MediumPosts:", "failed to fetch or parse: #{e.message}"
      end
    end

    private

    def merge_posts(posts)
      posts.uniq { |post| post.fetch("url") }.sort_by { |post| post.fetch("date") }.reverse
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
        "date" => DateTime.parse(post["date"].to_s).new_offset(0).iso8601,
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
        "description" => description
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

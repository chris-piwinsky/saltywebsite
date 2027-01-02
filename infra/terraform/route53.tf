locals {
  domain_name = "thesaltycurmudgeons.com"
}

# Points the domain at GitHub Pages.
data "aws_route53_zone" "selected" {
  name         = local.domain_name
  private_zone = false
}

resource "aws_route53_record" "apex" {
  zone_id = data.aws_route53_zone.selected.zone_id
  name    = local.domain_name
  type    = "A"
  ttl     = 300

  # GitHub Pages addresses
  records = [
    "185.199.108.153",
    "185.199.109.153",
    "185.199.110.153",
    "185.199.111.153",
  ]

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_route53_record" "www" {
  zone_id = data.aws_route53_zone.selected.zone_id
  name    = "www.${local.domain_name}"
  type    = "CNAME"
  ttl     = 300
  records = ["chris-piwinsky.github.io"]

  lifecycle {
    prevent_destroy = true
  }
}

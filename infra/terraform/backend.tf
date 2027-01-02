# State only: set the workspace's execution mode to "Local" so runs use this machine's or GitHub's AWS access.
terraform {
  cloud {
    organization = "chrispiwinsky-training"

    workspaces {
      name = "saltyinfra"
    }
  }
}

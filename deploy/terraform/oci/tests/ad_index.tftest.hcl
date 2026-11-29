# Plans the stack against a mocked OCI provider (no account, no credentials, nothing created)
# to check which availability domain the instance lands in and which ad_index values are refused.
#
#   terraform -chdir=deploy/terraform/oci init -backend=false
#   terraform -chdir=deploy/terraform/oci test

mock_provider "oci" {
  mock_data "oci_identity_availability_domains" {
    defaults = {
      availability_domains = [
        { id = "ad1", name = "Xyz:TEST-AD-1", compartment_id = "c" },
        { id = "ad2", name = "Xyz:TEST-AD-2", compartment_id = "c" },
        { id = "ad3", name = "Xyz:TEST-AD-3", compartment_id = "c" },
      ]
    }
  }
  mock_data "oci_core_images" {
    defaults = {
      images = [{ id = "ocid1.image.test" }]
    }
  }
}

# Synthetic values only: a documentation address range and a dummy key.
variables {
  region           = "us-phoenix-1"
  compartment_ocid = "ocid1.compartment.oc1..test"
  ssh_public_key   = "ssh-ed25519 AAAAtest test"
  admin_cidr       = "192.0.2.1/32"
}

run "first_availability_domain_by_default" {
  command = plan
  assert {
    condition     = oci_core_instance.relay.availability_domain == "Xyz:TEST-AD-1"
    error_message = "Without ad_index the instance must use the first availability domain."
  }
}

run "third_availability_domain_when_asked" {
  command = plan
  variables {
    ad_index = 2
  }
  assert {
    condition     = oci_core_instance.relay.availability_domain == "Xyz:TEST-AD-3"
    error_message = "ad_index = 2 must select the third availability domain."
  }
}

run "refuses_an_index_above_two" {
  command = plan
  variables {
    ad_index = 3
  }
  expect_failures = [var.ad_index]
}

run "refuses_a_negative_index" {
  command = plan
  variables {
    ad_index = -1
  }
  expect_failures = [var.ad_index]
}

run "refuses_a_fractional_index" {
  command = plan
  variables {
    ad_index = 1.5
  }
  expect_failures = [var.ad_index]
}

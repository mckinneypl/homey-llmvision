# Homey LLMVision - Home Assistant Timeline Integration

Optional companion package for Homey LLMVision v1.9.0.

The Homey and Home Assistant LLM Vision projects are
independent and unaffiliated.

## Publishing methods

### Image URL

Publish analysis results with an accessible HTTP or HTTPS
image URL.

Requires Home Assistant MQTT, Downloader, and LLM Vision
with Timeline enabled.

### Image Token

Publish an actual Homey image token and analysis results.
No Media Store, public image URL, or HomeyScript is required.

Requires Home Assistant MQTT, LLM Vision with Timeline
enabled, and the included Homey Timeline Bridge.

## Prerequisites

- Homey LLMVision v1.9.0
- A working MQTT broker
- Home Assistant connected to the same broker
- Home Assistant LLM Vision with the create_event action

Development testing used Home Assistant LLM Vision 1.7.1.
Compatibility with other versions is not guaranteed.

## Step 1 - Configure MQTT on Homey

Open the LLMVision app settings.

Enable Home Assistant Timeline Integration.

Enter your MQTT broker URL, username, password, and topic.
The broker may run on Homey, Home Assistant, or elsewhere.

Example URL:

    mqtt://192.168.1.100:1883

Default topic:

    homey/llmvision/timeline/event

Save settings and select Test Saved MQTT Connection.

The test confirms connectivity and authentication, not
publishing permissions or Timeline creation.

## Step 2 - Install the optional Timeline Bridge

Required only for direct Image Token publishing.

Copy the included homey_timeline_bridge directory into
the Home Assistant custom_components directory.

The resulting structure must be:

    custom_components/
      homey_timeline_bridge/
        __init__.py
        manifest.json
        services.yaml

Merge configuration_example.yaml into configuration.yaml.

Check the configuration and restart Home Assistant.

Confirm that this action appears in Developer Tools:

    homey_timeline_bridge.save_image

## Step 3 - Configure Downloader

Required only for Image URL publishing.

Install or configure the native Home Assistant Downloader
integration.

Its destination must match the LLM Vision snapshot directory.

For the tested LLM Vision version:

    /media/llmvision/snapshots

See:
https://www.home-assistant.io/integrations/downloader/

## Step 4 - Create Home Assistant helpers

Create a Text helper:

    Name: Homey Timeline Last Event ID
    Entity ID: input_text.homey_timeline_last_event_id
    Maximum length: 100

Create a Toggle helper:

    Name: Homey LLMVision
    Entity ID: input_boolean.homey_llmvision

The Toggle helper acts as a generic Timeline grouping entity.
You may customize the routing to use your own entities.

Verify the actual entity IDs after creating the helpers.

## Step 5 - Create the receiving automation

Create a new Home Assistant automation.

Open Edit in YAML and replace the contents with the
included timeline_automation.yaml file.

Confirm the MQTT topic matches the Homey app settings.

Confirm snapshot_dir matches the actual Timeline directory.

If using only one publishing method, remove the unused
image-source branch and its associated validation clause
if Home Assistant requires the unused action to be registered.

## Step 6 - Create a Homey Advanced Flow

Connect an existing analysis action to one of the
new publishing cards:

    Publish Analysis with Image URL

or:

    Publish Analysis with Image Token

Supply the appropriate image URL or image token.

Map the analysis tokens for summary, activity,
security level, and confidence.

Event Name and Camera Name are user-defined.

Run the Flow and verify that the Timeline displays
both the event description and image.

## Troubleshooting

### MQTT connection refused

Verify the broker address and port.

Use the mqtt:// scheme for standard MQTT.
Check the exact username and password.

Do not use the Home Assistant web interface port.

### Event appears without an image

Verify that the source image is accessible for URL publishing.

Check the Downloader destination, automation trace,
and LLM Vision snapshot storage directory.

### Image Token publishing fails

Confirm the Timeline Bridge is installed and its action
is available.

Check the automation trace for image verification errors.

The publisher accepts JPEG and PNG images up to 5 MB
before Base64 encoding.

### LLM Vision storage directory changes

Update these locations consistently:

- Timeline Bridge configuration
- Downloader destination
- Receiving automation snapshot_dir variable

No Homey application source changes should be required.

### Duplicate events

The included helper prevents consecutive duplicate
event identifiers. It is not a persistent event history.

## Privacy

Use a trusted MQTT broker and restrict topic access
to authorized publishers and subscribers.

Camera images are transmitted through MQTT.
Standard mqtt:// connections are not encrypted.

Automation traces may contain image data and URLs.
Use appropriate access controls.

## Validation and limitations

Both publishing methods have passed developer-reported
end-to-end testing.

The final download-completion monitoring and regression
tests must be completed before declaring the release ready.

This package is shared as-is without a commitment to
ongoing maintenance or technical support.

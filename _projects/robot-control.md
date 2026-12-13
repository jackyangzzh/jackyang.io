---
weight: 6
title: 'Robot Control Through VR'
seo_title: 'Robot Control Through VR — UR5 Teleoperation & ROS'
highlight:
  text: Watch a lab experiment replayed in VR
  target: lab-replay
description: >
  A real-time VR control loop for a UR5 robotic arm, built in the UW Graphics Group, plus a tool for replaying arm motion from 15+ lab-experiment datasets.
date: '2020-09-01'
end_date: '2022-05-01'
category: research
image: 
  # `path` is the link-preview card (JPEG: not every preview crawler reads WebP);
  # `src` is the image the page shows.
  path: /assets/img/projects/mimicry-card.jpg
  src: /assets/img/projects/mimicry.webp
  srcset:
    - [480, /assets/img/projects/mimicry-480.webp]
    - [720, /assets/img/projects/mimicry-720.webp]
    - [854, /assets/img/projects/mimicry.webp]
  alt: VR simulation of an industrial robotic arm moving objects between worktables
links:
  - title: Teleoperation demo
    url: https://www.youtube.com/watch?v=vwSFuWbTOUY
  - title: Motion replay demo
    url: https://www.youtube.com/watch?v=LLw-ksfGENA

---
I was a graphics researcher in UW–Madison's Graphics Group from September 2020 to May 2022. I built a **real-time VR control loop** mapping hand movements to a UR5 robotic arm, and when the pandemic cut off lab access, I added a Unity playback tool for **replaying arm motion from 15+ lab-experiment datasets**. Building on an existing desktop demo, I integrated **Vive input, ROS communication, RelaxedIK, and Unity motion playback**.

{% include project-video.html id="vwSFuWbTOUY" title="VR Robot Control Demonstration" %}

## From hand movement to joint motion

When the operator moves the Vive controller, Unity on Windows sends a position goal over **ROS# and rosbridge** to RelaxedIK on Linux; the solved joint angles return along the same bridge to animate the arm model. Replay bypasses the solver altogether, driving local animation clips straight from recorded joint values.

I didn't write the inverse kinematics—**RelaxedIK supplied the solver**, trading exact pose matching for smooth, continuous, collision-free joint motion. My job was bridging it to real-time VR interaction and 3D visualization.

{% include diagram.html
  src="/assets/img/projects/robot-control/01-system-architecture.svg"
  title="Live control and recorded playback"
  height="580"
  alt="Live Vive input becomes a position goal, passes through ROS# and rosbridge to external RelaxedIK, and returns as joint angles for the Unity UR5 display. A separate CSV path constructs animation curves for local arm and gripper playback."
  caption="Two paths to the same model: solve a live goal, or replay recorded joints."
%}

## Holding the goal still

A clutch switches between following the controller and holding the target, so the operator can reposition their hand without moving the goal, a bit like lifting a mouse off the desk. ROS# converts Unity coordinates into ROS coordinates. My version publishes **position goals only, with a fixed orientation**, and it doesn't calibrate the VR space against the robot's physical origin. That would be a separate task.

{% include diagram.html
  src="/assets/img/projects/robot-control/02-coordinate-time-contract.svg"
  title="Coordinates, goal state, and callbacks"
  height="630"
  alt="Unity position x, y, z maps to ROS z, minus x, y. The published orientation is the identity quaternion. Tracking adds controller displacement to the previous goal; holding retains the goal. Separate callbacks compute, publish, receive, and apply motion."
  caption="How Unity coordinates map to ROS, how the clutch holds the goal, and which callback does what."
%}

## Replaying experiments without the lab

After lab access stopped, I shifted to inspecting earlier experiments in VR. The importer maps six recorded arm angles and a gripper value onto the UR5 model and builds Unity animation curves from them, with restart and slider-seek controls.

It reconstructs the path, but not the original timing. The importer distributes rows evenly across roughly ten seconds instead of reading recorded timestamps, so **the true tempo is lost** and the arm and gripper can drift out of sync. If I revisited the tool, my first fix would be a single shared clock driven by the recorded timestamps.

{% include project-video.html id="LLw-ksfGENA" title="Robot Movement Recreation from Data" anchor=page.highlight.target %}

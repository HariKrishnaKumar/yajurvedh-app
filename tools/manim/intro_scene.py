"""
Yajurvedh PWA — 6-second gold-on-dark logo reveal for the Home hero background.

Usage:
    cd tools/manim
    manim -qh intro_scene.py IntroScene

Copy the rendered file to ../../assets/video/intro.mp4 (or use the command below):
    manim -qh -o ../../assets/video/intro.mp4 intro_scene.py IntroScene
"""

from pathlib import Path
from manim import (
    Scene,
    Circle,
    Line,
    Text,
    ImageMobject,
    VGroup,
    Group,
    Create,
    FadeIn,
    FadeOut,
    GrowFromCenter,
    Write,
    Indicate,
    Rotate,
    smooth,
    rate_functions,
    PI,
    DOWN,
    UP,
    ORIGIN,
)

BG_COLOR = "#0B0F14"
GOLD = "#C8A96A"
GOLD_DARK = "#A88442"
MUTED = "#B7B7B7"


class IntroScene(Scene):
    def construct(self):
        self.camera.background_color = BG_COLOR

        # Outer concentric ambient rings
        outer_ring = Circle(radius=2.6, color=GOLD_DARK, stroke_width=1.5, stroke_opacity=0.35)
        mid_ring = Circle(radius=1.9, color=GOLD, stroke_width=2.5, stroke_opacity=0.7)
        inner_glow = Circle(radius=1.45, color=GOLD, stroke_width=0, fill_color=GOLD, fill_opacity=0.06)

        # Subtle axial crosshairs echoing the emblem geometry
        axis_h = Line([-2.8, 0, 0], [2.8, 0, 0], color=GOLD_DARK, stroke_width=1, stroke_opacity=0.25)
        axis_v = Line([0, -2.8, 0], [0, 2.8, 0], color=GOLD_DARK, stroke_width=1, stroke_opacity=0.25)

        logo_path = Path(__file__).resolve().parents[2] / "images" / "logo-large.png"
        has_logo = logo_path.exists()

        # 0.0s – 1.8s: Rings draw in and axes fade
        self.play(
            Create(mid_ring, run_time=1.3, rate_func=smooth),
            FadeIn(outer_ring, scale=0.88, run_time=1.3),
            Create(axis_h, run_time=1.0),
            Create(axis_v, run_time=1.0),
        )

        # 1.8s – 3.4s: Emblem reveal + soft ambient glow
        if has_logo:
            emblem = ImageMobject(str(logo_path)).set_height(2.4).move_to(ORIGIN)
            self.play(
                FadeIn(inner_glow, scale=0.7, run_time=0.9),
                FadeIn(emblem, scale=0.82, run_time=1.2, rate_func=rate_functions.ease_out_cubic),
                Rotate(outer_ring, angle=PI / 4, run_time=1.6),
            )
            center_group = Group(emblem, mid_ring, outer_ring, inner_glow, axis_h, axis_v)
        else:
            monogram = Text("Y", font="Poppins", font_size=96, color=GOLD, weight="BOLD")
            self.play(
                FadeIn(inner_glow, scale=0.7, run_time=0.9),
                GrowFromCenter(monogram, run_time=1.0),
                Rotate(outer_ring, angle=PI / 4, run_time=1.6),
            )
            center_group = Group(monogram, mid_ring, outer_ring, inner_glow, axis_h, axis_v)

        # 3.4s – 5.0s: Shift up slightly and reveal wordmark + tagline
        wordmark = Text("YAJURVEDH", font="Poppins", font_size=38, color=GOLD, weight="SEMIBOLD")
        tagline = Text("Connecting great ambition", font="Poppins", font_size=18, color=MUTED)
        wordmark.next_to(mid_ring, DOWN, buff=0.55)
        tagline.next_to(wordmark, DOWN, buff=0.22)

        self.play(
            center_group.animate.shift(UP * 0.45),
            Write(wordmark, run_time=1.1),
            FadeIn(tagline, shift=UP * 0.15, run_time=0.9),
        )
        wordmark.move_to([0, -1.85, 0])
        tagline.next_to(wordmark, DOWN, buff=0.18)

        # 5.0s – 6.0s: Subtle shimmer pulse and calm hold/fade
        self.play(
            Indicate(mid_ring, color=GOLD, scale_factor=1.04, run_time=0.6),
        )
        self.play(
            FadeOut(Group(center_group, wordmark, tagline), run_time=0.6),
        )

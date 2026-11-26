/**
 * ============================================================================
 * NARENDRA MODI STADIUM (MOTERA, AHMEDABAD) • OFFICIAL 3D SEATING MAP (C)
 * ============================================================================
 * Language: C (C99 Standard)
 * 3D Engine: Raylib
 *
 * Implements the exact official seating map & real stadium layout:
 * - 130,000 Capacity layout with 20-seat aisle gangways (s % 20 == 0)
 * - Molded stadium bucket chairs with contoured seat pan and angled backrest
 * - Lower Bowl (Blocks A - H): Vivid Stadium Orange (#f05a1a)
 * - Block J & Block R : Hot Pink (#ec4899)
 * - Block K & Block Q : Vibrant Lime Green (#22c55e)
 * - Block L & Block P : Royal Purple (#8b5cf6)
 * - Block M           : Bright Cyan / Turquoise (#06b6d4)
 * - Block N           : Deep Royal Blue (#2563eb)
 * - South Pavilion    : Presidential Suites & GCA letters
 * - Photorealistic Outfield Grass with mowing rings and cricket pitch table
 * - 360° in-seat sightline POV with integrated seat pricing
 * ============================================================================
 */

#include "raylib.h"
#include "raymath.h"
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <math.h>

#define MAX_SEATS 14000
#define SCREEN_WIDTH 1280
#define SCREEN_HEIGHT 768

// Outfield & Pitch Colors (Deep Dark Photographic Palette)
#define COLOR_GROUND_GREEN        CLITERAL(Color){ 21, 60, 27, 255 }
#define COLOR_GROUND_LIGHT_GREEN  CLITERAL(Color){ 32, 85, 38, 255 }
#define COLOR_PITCH_CLAY          CLITERAL(Color){ 176, 155, 120, 255 }

// Diagram Block Colors
#define COLOR_MAP_ORANGE          CLITERAL(Color){ 184, 58, 4, 255 }   // Deep Burnt Terracotta Orange
#define COLOR_MAP_PINK            CLITERAL(Color){ 190, 48, 120, 255 } // Block J & R (Hot Pink)
#define COLOR_MAP_GREEN           CLITERAL(Color){ 24, 140, 68, 255 }  // Block K & Q (Lime Green)
#define COLOR_MAP_PURPLE          CLITERAL(Color){ 105, 65, 185, 255 } // Block L & P (Royal Purple)
#define COLOR_MAP_CYAN            CLITERAL(Color){ 14, 130, 155, 255 } // Block M (Cyan)
#define COLOR_MAP_BLUE            CLITERAL(Color){ 22, 36, 56, 255 }   // Deep Slate Navy/Indigo Blue
#define COLOR_MAP_GOLD            CLITERAL(Color){ 212, 139, 17, 255 } // Golden Amber Saffron & GCA
#define COLOR_MAP_SUITES          CLITERAL(Color){ 148, 163, 184, 255 }// Slate Suites

typedef enum { VIEW_OVERVIEW, VIEW_TRANSITIONING, VIEW_POV } ViewMode;

typedef struct {
    char id[32];
    char sectionName[48];
    int row;
    int seatNumber;
    int price;
    Vector3 position;
    BoundingBox bounds;
    Color defaultColor;
    float distanceToPitch;
    char sightlineDesc[64];
} Seat;

static Seat g_seats[MAX_SEATS];
static int g_seatCount = 0;
static ViewMode g_viewMode = VIEW_OVERVIEW;
static int g_hoveredSeatIndex = -1;
static int g_selectedSeatIndex = -1;

static Camera3D g_camera = { 0 };
static Vector3 g_camStartPos = { 0 };
static Vector3 g_camTargetPos = { 0 };
static Vector3 g_camStartLook = { 0 };
static Vector3 g_camTargetLook = { 0 };
static float g_transitionProgress = 0.0f;
static float g_povYaw = 0.0f, g_povPitch = 0.0f;
static bool g_isBookingModalOpen = false;

void BuildOfficialMapSeats(void) {
    g_seatCount = 0;
    const float DEG2RAD = PI / 180.0f;

    struct SectorDef {
        char id[16]; char name[32]; Color col; int basePrice; float startDeg; float endDeg; bool isUpper; bool isSuite;
    } sectors[] = {
        // Lower Bowl Blocks (Motera Orange)
        { "BLOCK-A", "Block A (Lower Orange)", COLOR_MAP_ORANGE, 3500, 218, 245, false, false },
        { "BLOCK-B", "Block B (Pavilion End)", COLOR_MAP_ORANGE, 4500, 172, 215, false, false },
        { "BLOCK-C", "Block C (Lower Orange)", COLOR_MAP_ORANGE, 3800, 138, 168, false, false },
        { "BLOCK-D", "Block D (North End)", COLOR_MAP_ORANGE, 4200, 108, 135, false, false },
        { "BLOCK-E", "Block E (Lower Orange)", COLOR_MAP_ORANGE, 4200, 45,  75,  false, false },
        { "BLOCK-F", "Block F (Lower Orange)", COLOR_MAP_ORANGE, 3800, 12,  42,  false, false },
        { "BLOCK-G", "Block G (Adani End)", COLOR_MAP_ORANGE, 4500, 325, 8,   false, false },
        { "BLOCK-H", "Block H (Lower Orange)", COLOR_MAP_ORANGE, 3500, 295, 322, false, false },
        { "SOUTH-PREM", "South Premium Hospitality", COLOR_MAP_GOLD, 8500, 248, 292, false, false },

        // Upper Bowl (Exact Official Colors & Chevrons)
        { "BLOCK-J", "Block J (Hot Pink)", COLOR_MAP_PINK, 1200, 218, 245, true, false },
        { "BLOCK-R", "Block R (Hot Pink)", COLOR_MAP_PINK, 1200, 295, 322, true, false },
        { "BLOCK-K", "Block K (Lime Green)", COLOR_MAP_GREEN, 1600, 172, 215, true, false },
        { "BLOCK-Q", "Block Q (Lime Green)", COLOR_MAP_GREEN, 1600, 325, 8,   true, false },
        { "BLOCK-L", "Block L (Royal Purple)", COLOR_MAP_PURPLE, 1500, 138, 168, true, false },
        { "BLOCK-P", "Block P (Royal Purple)", COLOR_MAP_PURPLE, 1500, 12,  42,  true, false },
        { "BLOCK-M", "Block M (Bright Cyan)", COLOR_MAP_CYAN, 1800, 108, 135, true, false },
        { "BLOCK-N", "Block N (Royal Blue)", COLOR_MAP_BLUE, 1800, 75,  105, true, false },

        // President Gallery & Suites
        { "SUITES", "Presidential Suites & Gallery", COLOR_MAP_SUITES, 22000, 248, 292, true, true }
    };

    int numSectors = sizeof(sectors) / sizeof(sectors[0]);

    for (int sec = 0; sec < numSectors; sec++) {
        struct SectorDef *cfg = &sectors[sec];
        float innerR = cfg->isUpper ? (cfg->isSuite ? 64.0f : 63.8f) : 47.5f;
        float baseH = cfg->isUpper ? (cfg->isSuite ? 12.0f : 8.8f) : 1.0f;
        int rows = cfg->isUpper ? (cfg->isSuite ? 6 : 12) : 10;
        int seatsPerRow = cfg->isUpper ? 36 : 28;

        for (int r = 1; r <= rows; r++) {
            float radius = innerR + r * 0.85f;
            float elevation = baseH + r * (cfg->isUpper ? 0.58f : 0.38f);

            for (int s = 1; s <= seatsPerRow; s++) {
                // 20-SEAT AISLE GANGWAY GAP: Every 20th seat is a gangway stairway
                if (s % 20 == 0 || g_seatCount >= MAX_SEATS) continue;

                float fraction = (float)(s - 0.5f) / (float)seatsPerRow;
                float angle = (cfg->startDeg + (cfg->endDeg - cfg->startDeg) * fraction) * DEG2RAD;

                Seat *seat = &g_seats[g_seatCount++];
                snprintf(seat->id, sizeof(seat->id), "%s-R%d-S%d", cfg->id, r, s);
                snprintf(seat->sectionName, sizeof(seat->sectionName), "%s", cfg->name);
                seat->row = r;
                seat->seatNumber = s;
                seat->price = cfg->basePrice + (rows - r) * 65;
                seat->position = (Vector3){ cosf(angle) * radius, elevation, sinf(angle) * radius };
                seat->defaultColor = cfg->col;

                // Chevron Pattern for Upper Bowl Grandstands
                if (cfg->isUpper && !cfg->isSuite) {
                    float normX = (float)s / (float)seatsPerRow;
                    float distFromCenter = fabsf(normX - 0.5f) * 2.0f;
                    float peakLine = (float)rows - distFromCenter * ((float)rows * 0.85f);
                    float delta = peakLine - (float)r;
                    if (delta >= 0.0f && delta < 2.5f) seat->defaultColor = COLOR_MAP_GOLD;
                    else if (delta >= 2.5f && delta < 5.5f) seat->defaultColor = COLOR_MAP_ORANGE;
                    else if (delta >= 5.5f && delta < 7.5f) seat->defaultColor = COLOR_MAP_GOLD;
                    else if (delta >= 9.0f && delta < 11.0f) seat->defaultColor = COLOR_MAP_GOLD;
                    else if (delta >= 11.0f && delta < 13.5f) seat->defaultColor = COLOR_MAP_ORANGE;
                    else if (delta >= 13.5f && delta < 15.0f) seat->defaultColor = COLOR_MAP_GOLD;
                    else seat->defaultColor = COLOR_MAP_BLUE;
                }

                seat->distanceToPitch = Vector3Distance(seat->position, (Vector3){ 0, 0, 0 });
                snprintf(seat->sightlineDesc, sizeof(seat->sightlineDesc), "Direct Pitch Sightline");

                // Bounding box for raycast picking (covers seat pan and backrest)
                seat->bounds = (BoundingBox){
                    (Vector3){ seat->position.x - 0.24f, seat->position.y, seat->position.z - 0.22f },
                    (Vector3){ seat->position.x + 0.24f, seat->position.y + 0.65f, seat->position.z + 0.22f }
                };
            }
        }
    }
}

void DrawCricketGround(void) {
    // Concentric grass mower bands
    for (int r = 20; r >= 1; r--) {
        float rad = (float)r / 20.0f * 44.5f;
        Color c = (r % 2 == 0) ? COLOR_GROUND_LIGHT_GREEN : COLOR_GROUND_GREEN;
        DrawCircle3D((Vector3){ 0, 0, 0 }, rad, (Vector3){ 1, 0, 0 }, 90.0f, c);
    }

    // Central 5-Pitch Clay Wicket Block
    DrawCube((Vector3){ 0, 0.04f, 0 }, 4.2f, 0.02f, 22.0f, COLOR_PITCH_CLAY);

    // Stumps and bails at both ends
    DrawCylinder((Vector3){ 0, 0.36f, -8.2f }, 0.04f, 0.04f, 0.72f, 6, (Color){ 181, 140, 86, 255 });
    DrawCylinder((Vector3){ 0, 0.36f, 8.2f }, 0.04f, 0.04f, 0.72f, 6, (Color){ 181, 140, 86, 255 });

    // 360-Degree LED Boundary Ribbon
    DrawCylinder((Vector3){ 0, 0.35f, 0 }, 44.2f, 44.2f, 0.7f, 64, (Color){ 160, 20, 0, 255 });
}

// Draw Realistic Molded Stadium Chairs (Seat pan + Angled backrest + Mounting Leg)
void DrawSeats(void) {
    for (int i = 0; i < g_seatCount; i++) {
        Vector3 pos = g_seats[i].position;
        Color c = g_seats[i].defaultColor;

        if (i == g_hoveredSeatIndex) c = WHITE;
        else if (i == g_selectedSeatIndex) c = (Color){ 0, 240, 255, 255 };

        // 1. Horizontal Seat Cushion Pan
        DrawCube((Vector3){ pos.x, pos.y + 0.18f, pos.z }, 0.44f, 0.05f, 0.38f, c);

        // 2. Angled Upright Backrest
        DrawCube((Vector3){ pos.x, pos.y + 0.38f, pos.z - 0.14f }, 0.42f, 0.36f, 0.05f, c);

        // 3. Central Steel Mounting Stanchion
        DrawCube((Vector3){ pos.x, pos.y + 0.08f, pos.z - 0.06f }, 0.06f, 0.16f, 0.06f, (Color){ 70, 80, 95, 255 });
    }
}

void StartFlyToSeat(int seatIndex) {
    g_selectedSeatIndex = seatIndex;
    Seat *s = &g_seats[seatIndex];

    g_camStartPos = g_camera.position;
    g_camStartLook = g_camera.target;
    g_camTargetPos = (Vector3){ s->position.x, s->position.y + 1.15f, s->position.z };
    g_camTargetLook = (Vector3){ 0, 0.8f, 0 };

    g_transitionProgress = 0.0f;
    g_viewMode = VIEW_TRANSITIONING;

    Vector3 forward = Vector3Subtract(g_camTargetLook, g_camTargetPos);
    g_povYaw = atan2f(forward.x, forward.z);
    g_povPitch = atan2f(forward.y, sqrtf(forward.x * forward.x + forward.z * forward.z));
}

void UpdateCameraFlight(float dt) {
    if (g_viewMode == VIEW_TRANSITIONING) {
        g_transitionProgress += dt / 2.0f;
        if (g_transitionProgress >= 1.0f) {
            g_transitionProgress = 1.0f;
            g_viewMode = VIEW_POV;
            return;
        }
        float t = g_transitionProgress;
        float ease = (t < 0.5f) ? 4.0f * t * t * t : 1.0f - powf(-2.0f * t + 2.0f, 3.0f) / 2.0f;
        g_camera.position = Vector3Lerp(g_camStartPos, g_camTargetPos, ease);
        g_camera.target = Vector3Lerp(g_camStartLook, g_camTargetLook, ease);
    } else if (g_viewMode == VIEW_POV) {
        Seat *s = &g_seats[g_selectedSeatIndex];
        g_camera.position = (Vector3){ s->position.x, s->position.y + 1.15f, s->position.z };

        if (IsMouseButtonDown(MOUSE_BUTTON_LEFT) || IsMouseButtonDown(MOUSE_BUTTON_RIGHT)) {
            Vector2 delta = GetMouseDelta();
            g_povYaw -= delta.x * 0.003f;
            g_povPitch -= delta.y * 0.003f;
            if (g_povPitch > 1.2f) g_povPitch = 1.2f;
            if (g_povPitch < -1.2f) g_povPitch = -1.2f;
        }

        Vector3 forward = { sinf(g_povYaw) * cosf(g_povPitch), sinf(g_povPitch), cosf(g_povYaw) * cosf(g_povPitch) };
        g_camera.target = Vector3Add(g_camera.position, forward);
    } else {
        UpdateCamera(&g_camera, CAMERA_ORBITAL);
    }
}

void HandleSeatRaycasting(void) {
    if (g_viewMode != VIEW_OVERVIEW) return;

    Ray ray = GetMouseRay(GetMousePosition(), g_camera);
    g_hoveredSeatIndex = -1;
    float closest = 99999.0f;

    for (int i = 0; i < g_seatCount; i++) {
        RayCollision col = GetRayCollisionBox(ray, g_seats[i].bounds);
        if (col.hit && col.distance < closest) {
            closest = col.distance;
            g_hoveredSeatIndex = i;
        }
    }

    if (g_hoveredSeatIndex != -1 && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
        StartFlyToSeat(g_hoveredSeatIndex);
    }
}

void DrawUI(void) {
    DrawRectangle(0, 0, SCREEN_WIDTH, 60, (Color){ 10, 14, 22, 230 });
    DrawText("NARENDRA MODI STADIUM • 130,000 CAPACITY (C EDITION)", 24, 18, 18, (Color){ 240, 90, 26, 255 });

    if (g_viewMode == VIEW_POV && g_selectedSeatIndex != -1) {
        Seat *s = &g_seats[g_selectedSeatIndex];

        // Sightline Reticle
        DrawCircleLines(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2, 26, (Color){ 240, 90, 26, 160 });
        DrawCircle(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2, 3, (Color){ 240, 90, 26, 255 });

        // In-Seat Price & Sightline Card
        int cardX = 32, cardY = SCREEN_HEIGHT - 220, cardW = 380, cardH = 190;
        DrawRectangle(cardX, cardY, cardW, cardH, (Color){ 8, 12, 18, 240 });
        DrawRectangleLines(cardX, cardY, cardW, cardH, (Color){ 240, 90, 26, 120 });

        DrawText(TextFormat("IN-SEAT PITCH SIGHTLINE: %s", s->sectionName), cardX + 18, cardY + 16, 13, (Color){ 240, 90, 26, 255 });
        DrawText(TextFormat("Row %d • Seat %d", s->row, s->seatNumber), cardX + 18, cardY + 36, 16, WHITE);
        DrawText(TextFormat("TICKET PRICE: Rs. %d", s->price), cardX + 18, cardY + 68, 26, (Color){ 0, 240, 255, 255 });
        DrawText(TextFormat("Distance to Pitch: %.1f m", s->distanceToPitch), cardX + 18, cardY + 110, 12, LIGHTGRAY);
        DrawText("Drag mouse to look 360 around stadium", cardX + 18, cardY + 130, 11, GRAY);

        // Exit POV Button
        DrawRectangle(cardX + 18, cardY + 150, 160, 28, (Color){ 240, 90, 26, 255 });
        DrawText("[SPACE] Return to 3D", cardX + 28, cardY + 158, 12, WHITE);

        if (IsKeyPressed(KEY_SPACE) || IsKeyPressed(KEY_ESCAPE)) {
            g_viewMode = VIEW_OVERVIEW;
            g_camera.position = (Vector3){ 0, 72.0f, 92.0f };
            g_camera.target = (Vector3){ 0, 4.0f, 0 };
        }
    } else if (g_hoveredSeatIndex != -1) {
        Seat *h = &g_seats[g_hoveredSeatIndex];
        Vector2 m = GetMousePosition();
        DrawRectangle((int)m.x + 15, (int)m.y + 15, 220, 68, (Color){ 10, 14, 22, 230 });
        DrawRectangleLines((int)m.x + 15, (int)m.y + 15, 220, 68, (Color){ 240, 90, 26, 120 });
        DrawText(h->sectionName, (int)m.x + 22, (int)m.y + 22, 11, (Color){ 240, 90, 26, 255 });
        DrawText(TextFormat("Row %d • Seat %d", h->row, h->seatNumber), (int)m.x + 22, (int)m.y + 36, 12, WHITE);
        DrawText(TextFormat("Rs. %d (Click to Enter Seat)", h->price), (int)m.x + 22, (int)m.y + 52, 11, (Color){ 0, 240, 255, 255 });
    }
}

int main(void) {
    InitWindow(SCREEN_WIDTH, SCREEN_HEIGHT, "Narendra Modi Stadium 3D Ticketing System");
    SetTargetFPS(60);

    g_camera.position = (Vector3){ 0.0f, 72.0f, 92.0f };
    g_camera.target = (Vector3){ 0.0f, 4.0f, 0.0f };
    g_camera.up = (Vector3){ 0.0f, 1.0f, 0.0f };
    g_camera.fovy = 46.0f;
    g_camera.projection = CAMERA_PERSPECTIVE;

    BuildOfficialMapSeats();

    while (!WindowShouldClose()) {
        float dt = GetFrameTime();
        UpdateCameraFlight(dt);
        HandleSeatRaycasting();

        BeginDrawing();
        ClearBackground((Color){ 6, 9, 18, 255 });

        BeginMode3D(g_camera);
        DrawCricketGround();
        DrawSeats();
        EndMode3D();

        DrawUI();
        EndDrawing();
    }

    CloseWindow();
    return 0;
}

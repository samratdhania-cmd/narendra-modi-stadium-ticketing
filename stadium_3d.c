/**
 * ============================================================================
 * NARENDRA MODI STADIUM (MOTERA, AHMEDABAD) • OFFICIAL 3D SEATING MAP (C)
 * ============================================================================
 * Language: C (C99 Standard)
 * 3D Engine: Raylib
 *
 * Implements the exact official seating map:
 * - Lower Bowl (Blocks A - H): Warm Stadium Orange (#f97316)
 * - Block J & Block R : Hot Pink (#ec4899)
 * - Block K & Block Q : Vibrant Lime Green (#22c55e)
 * - Block L & Block P : Royal Purple (#8b5cf6)
 * - Block M           : Bright Cyan / Turquoise (#06b6d4)
 * - Block N           : Deep Royal Blue (#2563eb)
 * - South Premium & President Gallery Suites
 * - Circular outfield with N, NE, E, SE, S, SW, W, NW compass sectors.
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

// Official Diagram Colors
#define COLOR_GROUND_GREEN        CLITERAL(Color){ 30, 84, 40, 255 }
#define COLOR_GROUND_LIGHT_GREEN  CLITERAL(Color){ 38, 101, 50, 255 }
#define COLOR_PITCH_CLAY          CLITERAL(Color){ 199, 178, 143, 255 }

// Deep Dark Diagram Block Colors
#define COLOR_MAP_ORANGE          CLITERAL(Color){ 180, 52, 3, 255 }   // Deep Burnt Terracotta (A-H)
#define COLOR_MAP_PINK            CLITERAL(Color){ 157, 23, 77, 255 }  // Deep Magenta/Pink (J & R)
#define COLOR_MAP_GREEN           CLITERAL(Color){ 22, 101, 52, 255 }  // Deep Forest Green (K & Q)
#define COLOR_MAP_PURPLE          CLITERAL(Color){ 88, 28, 135, 255 }  // Deep Royal Purple (L & P)
#define COLOR_MAP_CYAN            CLITERAL(Color){ 14, 116, 144, 255 } // Deep Dark Cyan (Block M)
#define COLOR_MAP_BLUE            CLITERAL(Color){ 30, 58, 138, 255 }  // Deep Midnight Blue (Block N)
#define COLOR_MAP_GOLD            CLITERAL(Color){ 146, 64, 14, 255 }  // Deep Amber Gold
#define COLOR_MAP_SUITES          CLITERAL(Color){ 148, 163, 184, 255 }// Deep Slate Suites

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
        // Lower Bowl Blocks (Orange)
        { "BLOCK-A", "Block A (Bays 1-5)", COLOR_MAP_ORANGE, 3500, 218, 245, false, false },
        { "BLOCK-B", "Block B (Bays 1-9)", COLOR_MAP_ORANGE, 4500, 172, 215, false, false },
        { "BLOCK-C", "Block C (Bays 1-7)", COLOR_MAP_ORANGE, 3800, 138, 168, false, false },
        { "BLOCK-D", "Block D (Bays 1-5)", COLOR_MAP_ORANGE, 4200, 108, 135, false, false },
        { "BLOCK-E", "Block E (Bays 1-7)", COLOR_MAP_ORANGE, 4200, 45,  75,  false, false },
        { "BLOCK-F", "Block F (Bays 1-5)", COLOR_MAP_ORANGE, 3800, 12,  42,  false, false },
        { "BLOCK-G", "Block G (Bays 6-9)", COLOR_MAP_ORANGE, 4500, 325, 8,   false, false },
        { "BLOCK-H", "Block H (Bays 1-5)", COLOR_MAP_ORANGE, 3500, 295, 322, false, false },
        { "SOUTH-PREM", "South Premium Hospitality", COLOR_MAP_GOLD, 8500, 248, 292, false, false },

        // Upper Bowl (Exact Diagram Colors)
        { "BLOCK-J", "Block J (Hot Pink)", COLOR_MAP_PINK, 1200, 218, 245, true, false },
        { "BLOCK-R", "Block R (Hot Pink)", COLOR_MAP_PINK, 1200, 295, 322, true, false },
        { "BLOCK-K", "Block K (Lime Green)", COLOR_MAP_GREEN, 1600, 172, 215, true, false },
        { "BLOCK-Q", "Block Q (Lime Green)", COLOR_MAP_GREEN, 1600, 325, 8,   true, false },
        { "BLOCK-L", "Block L (Royal Purple)", COLOR_MAP_PURPLE, 1500, 138, 168, true, false },
        { "BLOCK-P", "Block P (Royal Purple)", COLOR_MAP_PURPLE, 1500, 12,  42,  true, false },
        { "BLOCK-M", "Block M (Bright Cyan)", COLOR_MAP_CYAN, 1800, 108, 135, true, false },
        { "BLOCK-N", "Block N (Royal Blue)", COLOR_MAP_BLUE, 1800, 75,  105, true, false },

        // President Gallery & Suites
        { "SUITES", "President Gallery & Suites", COLOR_MAP_SUITES, 22000, 248, 292, true, true }
    };

    int numSectors = sizeof(sectors) / sizeof(sectors[0]);

    for (int sec = 0; sec < numSectors; sec++) {
        struct SectorDef *cfg = &sectors[sec];
        float innerR = cfg->isUpper ? (cfg->isSuite ? 64.0f : 62.5f) : 48.5f;
        float baseH = cfg->isUpper ? (cfg->isSuite ? 12.0f : 9.6f) : 1.0f;
        int rows = cfg->isUpper ? (cfg->isSuite ? 5 : 10) : 8;
        int seatsPerRow = cfg->isUpper ? 32 : 26;

        for (int r = 1; r <= rows; r++) {
            float radius = innerR + r * 0.9f;
            float elevation = baseH + r * (cfg->isUpper ? 0.65f : 0.45f);

            for (int s = 1; s <= seatsPerRow; s++) {
                if (s % 10 == 0 || g_seatCount >= MAX_SEATS) continue;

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
                seat->distanceToPitch = Vector3Distance(seat->position, (Vector3){ 0, 0, 0 });
                snprintf(seat->sightlineDesc, sizeof(seat->sightlineDesc), "Direct Pitch Sightline");

                seat->bounds = (BoundingBox){
                    (Vector3){ seat->position.x - 0.24f, seat->position.y, seat->position.z - 0.22f },
                    (Vector3){ seat->position.x + 0.24f, seat->position.y + 0.54f, seat->position.z + 0.22f }
                };
            }
        }
    }
}

void DrawCricketGround(void) {
    for (int r = 16; r >= 1; r--) {
        float rad = (float)r / 16.0f * 45.0f;
        Color c = (r % 2 == 0) ? COLOR_GROUND_LIGHT_GREEN : COLOR_GROUND_GREEN;
        DrawCircle3D((Vector3){ 0, 0, 0 }, rad, (Vector3){ 1, 0, 0 }, 90.0f, c);
    }
    DrawCube((Vector3){ 0, 0.04f, 0 }, 3.05f, 0.02f, 20.12f, COLOR_PITCH_CLAY);
    DrawCylinder((Vector3){ 0, 0.36f, -8.2f }, 0.04f, 0.04f, 0.72f, 6, (Color){ 181, 140, 86, 255 });
    DrawCylinder((Vector3){ 0, 0.36f, 8.2f }, 0.04f, 0.04f, 0.72f, 6, (Color){ 181, 140, 86, 255 });

    // Boundary Ribbon
    DrawCylinder((Vector3){ 0, 0.35f, 0 }, 44.6f, 44.6f, 0.7f, 48, (Color){ 160, 20, 0, 255 });
}

void DrawSeats(void) {
    Vector3 seatSize = (Vector3){ 0.48f, 0.54f, 0.44f };
    for (int i = 0; i < g_seatCount; i++) {
        Color c = g_seats[i].defaultColor;
        if (i == g_hoveredSeatIndex) c = WHITE;
        else if (i == g_selectedSeatIndex) c = (Color){ 0, 240, 255, 255 };
        DrawCubeV(g_seats[i].position, seatSize, c);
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
        g_transitionProgress += dt / 1.8f;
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
    DrawText("NARENDRA MODI STADIUM • OFFICIAL SEATING MAP (C EDITION)", 24, 18, 18, (Color){ 249, 115, 22, 255 });

    if (g_viewMode == VIEW_POV && g_selectedSeatIndex != -1) {
        Seat *s = &g_seats[g_selectedSeatIndex];

        DrawCircleLines(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2, 26, (Color){ 249, 115, 22, 160 });
        DrawCircle(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2, 3, (Color){ 249, 115, 22, 255 });

        int cardX = 32, cardY = SCREEN_HEIGHT - 220, cardW = 380, cardH = 190;
        DrawRectangle(cardX, cardY, cardW, cardH, (Color){ 8, 12, 18, 240 });
        DrawRectangleLines(cardX, cardY, cardW, cardH, (Color){ 249, 115, 22, 200 });

        DrawText(TextFormat("%s • Row %d • Seat %d", s->sectionName, s->row, s->seatNumber), cardX + 16, cardY + 14, 14, WHITE);
        DrawText(TextFormat("TICKET PRICE: INR %d", s->price), cardX + 16, cardY + 38, 22, (Color){ 249, 115, 22, 255 });
        DrawText(TextFormat("Distance to Pitch: %.1f m  |  Sightline: Clear", s->distanceToPitch), cardX + 16, cardY + 70, 11, (Color){ 160, 180, 200, 255 });
        DrawText("Drag mouse in 360 to look around from your seat", cardX + 16, cardY + 90, 10, (Color){ 120, 140, 160, 255 });

        Rectangle btnBook = { (float)cardX + 16, (float)cardY + 124, 160, 42 };
        Rectangle btnBack = { (float)cardX + 190, (float)cardY + 124, 160, 42 };
        bool hBook = CheckCollisionPointRec(GetMousePosition(), btnBook);
        bool hBack = CheckCollisionPointRec(GetMousePosition(), btnBack);

        DrawRectangleRec(btnBook, hBook ? (Color){ 255, 125, 30, 255 } : (Color){ 249, 115, 22, 255 });
        DrawText("Book This Seat", cardX + 40, cardY + 137, 13, WHITE);

        DrawRectangleRec(btnBack, hBack ? (Color){ 50, 60, 80, 255 } : (Color){ 30, 40, 55, 255 });
        DrawText("Back to Map", cardX + 228, cardY + 137, 13, RAYWHITE);

        if (hBook && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) g_isBookingModalOpen = true;
        if (hBack && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
            g_viewMode = VIEW_OVERVIEW;
            g_camera.position = (Vector3){ 0, 56.0f, 80.0f };
            g_camera.target = (Vector3){ 0, 4.0f, 0 };
        }
    }

    if (g_isBookingModalOpen && g_selectedSeatIndex != -1) {
        Seat *s = &g_seats[g_selectedSeatIndex];
        DrawRectangle(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT, (Color){ 0, 0, 0, 180 });
        int mX = (SCREEN_WIDTH - 420) / 2, mY = (SCREEN_HEIGHT - 220) / 2;
        DrawRectangle(mX, mY, 420, 220, (Color){ 14, 18, 26, 255 });
        DrawRectangleLines(mX, mY, 420, 220, (Color){ 0, 240, 255, 255 });

        DrawText("BOOKING CONFIRMED!", mX + 110, mY + 24, 18, (Color){ 0, 240, 255, 255 });
        DrawText(TextFormat("Seat: %s (Row %d, Seat %d)", s->sectionName, s->row, s->seatNumber), mX + 30, mY + 64, 13, WHITE);
        DrawText(TextFormat("Total: INR %d (GST Incl.)", s->price + 960), mX + 30, mY + 90, 14, (Color){ 249, 115, 22, 255 });

        Rectangle btnDone = { (float)mX + 120, (float)mY + 145, 180, 38 };
        if (CheckCollisionPointRec(GetMousePosition(), btnDone) && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
            g_isBookingModalOpen = false;
            g_viewMode = VIEW_OVERVIEW;
            g_camera.position = (Vector3){ 0, 56.0f, 80.0f };
            g_camera.target = (Vector3){ 0, 4.0f, 0 };
        }
        DrawRectangleRec(btnDone, (Color){ 0, 180, 200, 255 });
        DrawText("Done & Return", mX + 155, mY + 156, 13, BLACK);
    }
}

int main(void) {
    InitWindow(SCREEN_WIDTH, SCREEN_HEIGHT, "Narendra Modi Stadium • Official 3D Seating Map (C Edition)");

    g_camera.position = (Vector3){ 0.0f, 56.0f, 80.0f };
    g_camera.target = (Vector3){ 0.0f, 4.0f, 0.0f };
    g_camera.up = (Vector3){ 0.0f, 1.0f, 0.0f };
    g_camera.fovy = 46.0f;
    g_camera.projection = CAMERA_PERSPECTIVE;

    BuildOfficialMapSeats();
    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        UpdateCameraFlight(GetFrameTime());
        if (!g_isBookingModalOpen) HandleSeatRaycasting();

        BeginDrawing();
            ClearBackground((Color){ 4, 6, 10, 255 });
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

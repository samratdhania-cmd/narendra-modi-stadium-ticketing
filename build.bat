@echo off
echo ====================================================================
echo   Narendra Modi Stadium 3D Ticketing System - Build Script (C)
echo ====================================================================

echo.
echo 1. Compiling Pure C Ticketing & Sightline Engine (No external dependencies)...
gcc ticketing_engine.c -o ticketing_engine.exe -lm
if %errorlevel% equ 0 (
    echo    [SUCCESS] ticketing_engine.exe built successfully!
    echo    Run it with: ticketing_engine.exe
) else (
    echo    [NOTE] GCC not found in PATH or MinGW needs setup. You can compile with any C compiler:
    echo           clang ticketing_engine.c -o ticketing_engine.exe
    echo           cl ticketing_engine.c
)

echo.
echo 2. To compile the full 3D interactive desktop application (stadium_3d.c):
echo    Make sure Raylib is installed, then run:
echo    gcc stadium_3d.c -o stadium.exe -lraylib -lopengl32 -lgdi32 -lwinmm
echo.
pause

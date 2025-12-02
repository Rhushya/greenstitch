# GreenStitch Seat Booking System

A React-based seat booking application for managing theater/venue seat reservations with real-time pricing, booking validation, and persistent storage.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Architecture](#architecture)
4. [Application Flow](#application-flow)
5. [Technical Implementation](#technical-implementation)
6. [Installation & Setup](#installation--setup)
7. [Usage Guide](#usage-guide)
8. [State Management](#state-management)
9. [Data Persistence](#data-persistence)
10. [Validation Rules](#validation-rules)

---

## Project Overview

This application provides a complete seat booking solution with an 8x10 grid layout (80 seats total). Users can select seats, view real-time pricing based on seat tiers, and confirm bookings that persist across browser sessions.

### Seat Grid Layout

```
Row A:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Premium
Row B:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Premium
Row C:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Premium
Row D:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Standard
Row E:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Standard
Row F:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Standard
Row G:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Economy
Row H:  [ 1 ][ 2 ][ 3 ][ 4 ][ 5 ][ 6 ][ 7 ][ 8 ][ 9 ][10]  -- Economy
```

---

## Features

### 1. Seat Selection
- Click on any available seat to select it
- Click again on a selected seat to deselect it
- Visual feedback with distinct colors:
  - Grey/White: Available seats
  - Green: Selected seats
  - Red: Booked seats (cannot be modified)

### 2. Tiered Pricing System
| Tier | Rows | Price per Seat |
|------|------|----------------|
| Premium | A, B, C | Rs.1000 |
| Standard | D, E, F | Rs.750 |
| Economy | G, H | Rs.500 |

### 3. Real-Time Price Calculation
- Total price updates instantly as seats are selected/deselected
- Displays cumulative cost of all selected seats

### 4. Live Seat Counters
- Available count: Shows remaining unbooked seats
- Selected count: Shows seats currently selected for booking
- Booked count: Shows total confirmed bookings

### 5. Booking Validation
- Maximum 8 seats allowed per booking transaction
- Error message displayed when limit exceeded
- Booked seats are locked and cannot be modified

### 6. Seat Continuity Rule
- Prevents leaving single available seats isolated between selections
- Pattern NOT allowed: [Selected] [Available] [Selected]
- Gaps due to already booked seats are permitted
- Ensures no orphaned seats that would be difficult to sell

### 7. Booking Confirmation
- Confirmation dialog before finalizing booking
- Displays seat count and total price
- Booking only proceeds upon user confirmation

### 8. Booking Persistence
- All bookings saved to browser localStorage
- Bookings survive page refreshes and browser restarts
- Automatic restoration of booked seats on page load

### 9. Clear Selection
- Clears all currently selected seats
- Does not affect already booked seats
- Allows users to start fresh with seat selection

### 10. System Reset
- Requires confirmation before proceeding
- Clears all bookings from storage
- Resets all seats to available state

### 11. Error Handling
- Animated error messages for validation failures
- Auto-dismissing notifications (3 seconds)
- Clear feedback for user actions

---

## Architecture

### Component Structure

```
src/
  |-- SeatBooking.js      # Main component with all logic
  |-- SeatBooking.css     # Styling for the application
  |-- App.js              # Root application component
  |-- index.js            # React entry point
  |-- index.css           # Global styles
```

### Data Model

```javascript
// Seat Object Structure
{
  id: "row-seat",        // Unique identifier (e.g., "0-5")
  row: number,           // Row index (0-7)
  seat: number,          // Seat index within row (0-9)
  status: string         // "available" | "selected" | "booked"
}

// Seats State Structure
seats: [
  [seat, seat, ...],     // Row A (10 seats)
  [seat, seat, ...],     // Row B (10 seats)
  ...                    // Total 8 rows
]
```

### Constants

```javascript
SEAT_STATUS = {
  AVAILABLE: 'available',
  SELECTED: 'selected',
  BOOKED: 'booked'
}

SEAT_PRICES = {
  PREMIUM: 1000,    // Rows 0-2 (A-C)
  STANDARD: 750,    // Rows 3-5 (D-F)
  ECONOMY: 500      // Rows 6-7 (G-H)
}

MAX_SEATS_PER_BOOKING = 8
STORAGE_KEY = 'greenstitch-booked-seats'
```

---

## Application Flow

### Initial Load Flow

```
Application Start
      |
      v
Check localStorage for booked seats
      |
      v
Initialize 8x10 seat grid
      |
      v
Mark previously booked seats as BOOKED
      |
      v
Render UI with current state
```

### Seat Selection Flow

```
User clicks on seat
      |
      v
Is seat BOOKED? ----YES----> Do nothing (exit)
      |
      NO
      v
Is seat SELECTED? ----YES----> Check continuity rule
      |                              |
      NO                             v
      |                        Would create isolated seat?
      v                              |
Selected count >= 8? ---YES---> Show error (exit)
      |                              |
      NO                             NO
      |                              |
      v                              v
Check continuity rule           Deselect seat
      |
      v
Would create isolated seat?
      |
      YES ----> Show error (exit)
      |
      NO
      v
Select seat (mark as SELECTED)
      |
      v
Update counters and price
```

### Booking Flow

```
User clicks "Book Selected Seats"
      |
      v
Any seats selected? ----NO----> Do nothing (exit)
      |
      YES
      v
Show confirmation dialog
(Seats: X, Total: Rs.Y)
      |
      v
User confirms? ----NO----> Cancel (exit)
      |
      YES
      v
Get existing booked seats from localStorage
      |
      v
Add newly selected seat IDs to list
      |
      v
Save updated list to localStorage
      |
      v
Update seat states to BOOKED
      |
      v
Update UI counters
```

### Reset Flow

```
User clicks "Reset All"
      |
      v
Show confirmation dialog
      |
      v
User confirms? ----NO----> Cancel (exit)
      |
      YES
      v
Clear localStorage
      |
      v
Reset all seats to AVAILABLE
      |
      v
Update UI counters
```

---

## Technical Implementation

### Key Functions

#### getSeatPrice(row)
Returns price based on row number:
- Rows 0-2: Premium (Rs.1000)
- Rows 3-5: Standard (Rs.750)
- Rows 6-7: Economy (Rs.500)

#### getSelectedCount() / getBookedCount() / getAvailableCount()
Iterates through seats array and counts seats matching each status.

#### calculateTotalPrice()
Sums up prices of all selected seats based on their row tier.

#### wouldCreateIsolatedSeat(rowSeats, seatIndex, newStatus)
Simulates the state change and checks if any available seat would be sandwiched between selected/booked seats.

#### handleSeatClick(row, seatIndex)
Main click handler that:
1. Blocks clicks on booked seats
2. Handles deselection with continuity check
3. Validates max seat limit
4. Handles selection with continuity check

#### handleBookSeats()
Confirms and processes the booking:
1. Shows confirmation with details
2. Persists to localStorage
3. Updates seat states

#### handleClearSelection()
Resets all selected seats to available without affecting booked seats.

#### handleReset()
After confirmation, clears all data and resets the application.

---

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)

### Steps

1. Navigate to the project directory:
```bash
cd GreenStitch-Frontend-Assessment
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Open your browser and visit:
```
http://localhost:3000
```

---

## Usage Guide

### Selecting Seats
1. Click on any grey (available) seat
2. The seat turns green indicating selection
3. Total price updates automatically
4. Selected count increases

### Deselecting Seats
1. Click on any green (selected) seat
2. The seat returns to grey (available)
3. Note: Deselection blocked if it would isolate an available seat

### Booking Seats
1. Select desired seats (max 8)
2. Click "Book Selected Seats" button
3. Review the confirmation dialog
4. Click OK to confirm or Cancel to abort
5. Booked seats turn red and become permanent

### Clearing Selection
1. Click "Clear Selection" button
2. All selected (green) seats return to available (grey)
3. Booked (red) seats remain unchanged

### Resetting System
1. Click "Reset All" button
2. Confirm in the dialog
3. All seats return to available state
4. All booking history is cleared

---

## State Management

The application uses React's useState hook for state management:

```javascript
const [seats, setSeats] = useState(initializeSeats());
const [errorMessage, setErrorMessage] = useState('');
```

### State Updates
- All state updates follow React's immutability principle
- Deep copies of seat arrays are created before modification
- useEffect hook handles error message auto-dismissal

---

## Data Persistence

### localStorage Structure

Key: `greenstitch-booked-seats`

Value: JSON array of seat IDs
```json
["0-3", "0-4", "2-5", "5-7"]
```

### Persistence Operations

**Save (on booking):**
```javascript
localStorage.setItem(STORAGE_KEY, JSON.stringify(bookedSeatIds));
```

**Load (on initialization):**
```javascript
const bookedSeats = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
```

**Clear (on reset):**
```javascript
localStorage.removeItem(STORAGE_KEY);
```

---

## Validation Rules

### Maximum Seats Rule
- Users cannot select more than 8 seats
- Error displayed: "Cannot select more than 8 seats per booking"

### Continuity Rule
- No available seat can be isolated between selected/booked seats
- Applies within each row independently
- Error displayed: "Cannot select/deselect: would leave an isolated available seat"

### Booked Seats Protection
- Booked seats cannot be clicked or modified
- Only system reset can clear booked seats

---

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge

Note: Requires localStorage support for booking persistence.

---

## Author

Developed as part of the GreenStitch Frontend Technical Assessment.

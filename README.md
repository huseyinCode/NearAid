
# NearAid

NearAid is a community driven website that allows people to find individuals, groups, and organisations that need volunteers for assistance. 

Our goal is to encourage people to help their community and promote social solidarity with their community by making it easier to find and organise volunteers.

## Installation

In order to run this project locally, you have to make sure that Node.js and npm are installed in your computer.

```bash
  git clone https://github.com/huseyinCode/NearAid.git
  cd NearAid
  npm install
  npm run server
  npm run dev
```
    
## Usage/Examples

NearAid allows users to find volunteers and volunteering oppurtunities

## Volunteers
1. Browse available open calls on the homepage.
2. Select a campaign that interests you.
3. Review the campaign description, location and requirements.
4. Follow the provided instructions to offer your assistance.

## For those who seek volunteers
1. Register an account or log in to an existing account.
2. Navigate to the Create Open Call page.
3. Enter the required information about your campaign.
4. Submit your open call to make it available to volunteers.

## Database Diagram

## Database Diagram

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS |o--o{ CAMPAIGNS : creates
    USERS |o--o{ CAMPAIGNS : reviews
    USERS ||--o{ PLEDGES : makes
    USERS |o--o{ PLEDGES : receives
    CAMPAIGNS ||--o{ PLEDGES : contains
```
## System Architecture

```mermaid
flowchart TD
    A["User Browser"] --> B["React Frontend"]
    B --> C["React Router"]
    B --> D["Authentication Context"]
    B --> E["API Client"]
    D --> E
    E -->|"HTTP Requests"| F["Node.js and Express"]
    F -->|"JSON Responses"| E
    F --> G["Authentication and Sessions"]
    F --> H["Database Operations"]
    G --> H
    H --> I[("SQLite Database")]
```
## Use Case Diagram

```mermaid
flowchart LR
    Guest["Guest"]
    User["User"]
    Org["Organisation"]
    Admin["Admin"]
    Recipient["Recipient"]

    Guest --> A(["Browse Campaigns"])
    Guest --> B(["Register"])
    Guest --> C(["Login"])

    User --> A
    User --> D(["Pledge Donations"])
    User --> E(["Volunteer"])
    User --> F(["Track Pledges"])

    Org --> G(["Create Campaigns"])
    Org --> H(["Track Campaign Status"])
    Org --> I(["Deliver Aid"])

    Admin --> J(["Approve Campaigns"])
    Admin --> K(["Reject Campaigns"])
    Admin --> L(["View Accounts"])
    Admin --> I

    Recipient --> M(["View Received Aid"])
```
## Site Map

```mermaid
flowchart LR
    A["NearAid"] --> B["Public Pages"]
    A --> C["Authentication"]
    A --> D["Protected Pages"]
    A --> E["Administration"]

    B --> F["Homepage"]
    B --> G["How It Works"]
    B --> H["Institutions"]
    B --> I["Campaign Details"]

    C --> J["Login"]
    C --> K["Register"]

    D --> L["Dashboard"]
    D --> M["Account"]
    D --> N["Create Open Call"]

    E --> O["Admin Login"]
    E --> P["Campaign Review"]
    E --> Q["Account Overview"]
```
## Campaign Status Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending : Organisation submits campaign
    Pending --> Approved : Admin approves
    Pending --> Rejected : Admin rejects
    Approved --> [*] : Published on homepage
    Rejected --> [*] : Remains hidden
```
## Campaign Submission and Approval

```mermaid
flowchart TD
    A["Organisation Logs In"] --> B["Create Open Call"]
    B --> C["Enter Campaign Details"]
    C --> D{"Valid Information?"}

    D -->|No| C
    D -->|Yes| E["Submit Campaign"]

    E --> F["Server Validation"]
    F --> G{"Valid Submission?"}

    G -->|No| C
    G -->|Yes| H[("Save as Pending")]

    H --> I["Admin Reviews Campaign"]
    I --> J{"Decision"}

    J -->|Approve| K["Publish Campaign"]
    J -->|Reject| L["Record Rejection"]

    K --> M["Visible on Homepage"]
    L --> N["Show Review Note to Organisation"]
```
## Registration and Login

```mermaid
flowchart TD
    A["Visitor"] --> B{"Has an Account?"}

    B -->|No| C["Register"]
    C --> D["Select Role"]
    D --> E["Enter Account Information"]
    E --> F{"Valid Information?"}

    F -->|No| E
    F -->|Yes| G["Hash Password"]
    G --> H[("Save User in Database")]
    H --> I["Create Session"]
    I --> J["Dashboard"]

    B -->|Yes| K["Login"]
    K --> L["Enter Email and Password"]
    L --> M{"Valid Credentials?"}

    M -->|No| N["Display Error"]
    N --> L

    M -->|Yes| O["Create Session"]
    O --> P{"Admin Without Return Path?"}

    P -->|Yes| Q["Admin Panel"]
    P -->|No| R["Homepage or Requested Page"]
```
## Donation and Volunteering Process

```mermaid
flowchart TD
    A["Browse Campaigns"] --> B["Select Campaign"]
    B --> C{"Logged In?"}

    C -->|No| D["Login"]
    D --> B

    C -->|Yes| E{"User Role?"}
    E -->|No| F["Access Restricted"]
    E -->|Yes| G{"Campaign Type?"}

    G -->|Donation| H["Enter Donation Amount"]
    G -->|Volunteering| I["Offer Volunteer Assistance"]

    H --> J["Submit Pledge"]
    I --> J

    J --> K[("Save Pledge")]
    K --> L["Organisation or Admin Selects Recipient"]
    L --> M["Mark as Delivered"]

    M --> N["Recipient Views Received Aid"]
    M --> O["User Tracks Delivery Status"]
```
## Campaign Approval Sequence Diagram

```mermaid
sequenceDiagram
    actor Organisation
    participant Frontend
    participant Backend
    participant Database
    actor Admin

    Organisation->>Frontend: Submit campaign
    Frontend->>Backend: POST /api/campaigns
    Backend->>Backend: Validate submission
    Backend->>Database: Insert pending campaign
    Database-->>Backend: Campaign saved
    Backend-->>Frontend: Confirmation
    Frontend-->>Organisation: Pending review

    Admin->>Frontend: Open admin panel
    Frontend->>Backend: Request pending campaigns
    Backend->>Database: Retrieve campaigns
    Database-->>Backend: Campaign records
    Backend-->>Frontend: Pending campaigns
    Frontend-->>Admin: Display campaigns

    Admin->>Frontend: Approve or reject
    Frontend->>Backend: PATCH /api/admin/campaigns/:id
    Backend->>Database: Update campaign status
    Database-->>Backend: Success
    Backend-->>Frontend: Updated status
    Frontend-->>Admin: Confirmation
```
## Authentication Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend
    participant Database

    User->>Frontend: Enter email and password
    Frontend->>Backend: POST /api/auth/login
    Backend->>Database: Find user by email
    Database-->>Backend: User record
    Backend->>Backend: Verify password

    alt Valid Credentials
        Backend->>Database: Create session
        Database-->>Backend: Session saved
        Backend-->>Frontend: User data and session cookie
        Frontend-->>User: Login successful
    else Invalid Credentials
        Backend-->>Frontend: 401 Unauthorized
        Frontend-->>User: Display error
    end
```
## Pledge and Delivery Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Backend
    participant Database
    actor Organisation
    actor Recipient

    User->>Backend: Submit donation or volunteer pledge
    Backend->>Backend: Validate pledge
    Backend->>Database: Save pledge
    Database-->>Backend: Success
    Backend-->>User: Pledge confirmed

    Organisation->>Backend: Request campaign pledges
    Backend->>Database: Retrieve pledges
    Database-->>Backend: Pledge records
    Backend-->>Organisation: Display pledges

    Organisation->>Backend: Select recipient and confirm delivery
    Backend->>Database: Update delivery status
    Database-->>Backend: Success
    Backend-->>Organisation: Delivery confirmed

    Recipient->>Backend: Request received aid
    Backend-->>Recipient: Display received aid

    User->>Backend: Check pledge status
    Backend-->>User: Display delivery status
```
## Data Flow Diagram - Level 0

```mermaid
flowchart LR
    G["Guest"] -->|"Search Requests"| N(("NearAid"))
    N -->|"Approved Campaigns"| G

    U["User"] -->|"Donation and Volunteer Pledges"| N
    N -->|"Pledge Status"| U

    O["Organisation"] -->|"Campaign Information"| N
    N -->|"Campaign Status and Pledges"| O

    A["Admin"] -->|"Approval and Rejection"| N
    N -->|"Pending Campaigns and Accounts"| A

    R["Recipient"] -->|"Account Request"| N
    N -->|"Received Aid Information"| R
```
## Data Flow Diagram - Level 1

```mermaid
flowchart TD
    U["User"] -->|"Credentials"| P1["1.0 Authentication"]
    P1 <--> D1[("Users")]
    P1 <--> D2[("Sessions")]

    O["Organisation"] -->|"Campaign Details"| P2["2.0 Campaign Management"]
    P2 -->|"Pending Campaign"| D3[("Campaigns")]

    A["Admin"] -->|"Review Decision"| P3["3.0 Campaign Review"]
    P3 <--> D3

    U -->|"Pledge Information"| P4["4.0 Pledge Management"]
    D3 -->|"Campaign Status"| P4
    P4 --> D4[("Pledges")]

    O -->|"Recipient Selection"| P5["5.0 Aid Delivery"]
    A -->|"Recipient Selection"| P5
    P5 <--> D4

    P5 -->|"Received Aid"| R["Recipient"]
    P5 -->|"Delivery Status"| U
```
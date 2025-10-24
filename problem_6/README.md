# Proposal architecture

## Problem statement
Design a real-time leaderboard system with the following requirements:

- Display top 10 users with scores on a website
- Provide live updates when leaderboard changes
- User actions increase scores (different points per action)
- Prevent unauthorized score manipulation
- Support ~1000 concurrent users

## Assumptions
- Each action type awards different points (configured in database)
- No maximum score limit
- Multiple users won't complete actions simultaneously (no race conditions)
- Historical score tracking required (audit trail)
- User authentication via JWT tokens

## Solution

### Technology stack

- NodeJS / Java
- MySQL
- DynamoDB
- Kafka

### Overview flow

```mermaid
graph TB
    Start([User Completes Action]) --> MySQL[MySQL: Store Action]
    MySQL --> CDC[CDC: Capture Change]
    CDC --> Kafka1[Kafka: action-completions]
    Kafka1 --> Stream1[Kafka Streams Stage 1:<br/>Sum Points Per User]
    Stream1 --> Kafka2[Kafka: user-scores-aggregated]
    Kafka2 --> Stream2[Kafka Streams Stage 2:<br/>Calculate Top 10<br/>Only Emit if Changed]
    Stream2 --> Decision{Top 10<br/>Changed?}
    
    Decision -->|Yes| Kafka3[Kafka: leaderboard-top-10]
    Decision -->|No| Stop1([No Broadcast])
    
    Kafka3 --> Consumer[Score Consumer]
    Consumer --> Parallel1[Save to DynamoDB]
    Consumer --> Parallel2[Publish to Kafka:<br/>leaderboard-broadcast]
    
    Parallel1 & Parallel2 --> Kafka4[Kafka: leaderboard-broadcast]
    Kafka4 --> SSE[SSE Service<br/>Consumer Group]
    SSE --> End([All Clients Updated])
    
    style Start fill:#e1f5ff,stroke:#333,stroke-width:3px
    style MySQL fill:#ffe1e1,stroke:#333,stroke-width:2px
    style Stream1 fill:#e1ffe1,stroke:#333,stroke-width:2px
    style Stream2 fill:#e1ffe1,stroke:#333,stroke-width:2px
    style Decision fill:#fff4e1,stroke:#333,stroke-width:3px
    style Kafka4 fill:#e1ffe1,stroke:#333,stroke-width:3px
    style SSE fill:#f0e1ff,stroke:#333,stroke-width:2px
    style End fill:#e1f5ff,stroke:#333,stroke-width:3px
    style Stop1 fill:#ddd,stroke:#333,stroke-width:2px
```

### Low level design

```mermaid
graph TB
    subgraph "Client Application"
        Browser[Web Browser]
    end
    
    subgraph "API Gateway / Load Balancer"
        LB[Load Balancer]
    end
    
    subgraph "API Service Pod"
        APIController[Action Controller<br/>POST /actions/:id/complete]
        JWTMiddleware[JWT Middleware<br/>Verify token & Extract user_id]
        ActionService[Action Service<br/>Validate action exists]
        MySQLRepo[MySQL Repository<br/>INSERT action_completion<br/>Transaction management]
    end
    
    subgraph "MySQL Database"
        MySQLMaster[(MySQL Primary<br/>- users<br/>- action_types<br/>- action_completions)]
        MySQLBinlog[Binary Log]
    end
    
    subgraph "CDC Pipeline"
        Debezium[Debezium]
        KafkaConnect[Kafka Connect]
    end
    
    subgraph "Kafka Topics & Streams"
        Topic1[Topic: action-completions<br/>Partitioned by user_id]
        
        StreamApp1[Kafka Streams Stage 1<br/>Purpose: Aggregate user scores<br/>GroupBy user_id, SUM points]
        StateStore1[(State Store<br/>user-scores-store)]
        
        Topic2[Topic: user-scores-aggregated<br/>KTable with all user scores]
        
        StreamApp2[Kafka Streams Stage 2<br/>Purpose: Calculate top 10<br/>Maintain TreeSet, Compare changes]
        StateStore2[(State Store<br/>top-10-state-store)]
        
        Topic3[Topic: leaderboard-top-10<br/>Only emits when top 10 changes]
        
        Topic4[Topic: leaderboard-broadcast<br/>For SSE fanout]
    end
    
    subgraph "Score Consumer Service"
        KafkaConsumer1[Kafka Consumer<br/>Poll leaderboard-top-10]
        DDBWriter[DynamoDB Writer<br/>Update Leaderboard]
        KafkaProducer1[Kafka Producer<br/>Publish to all partitions]
    end
    
    subgraph "DynamoDB"
        DDBTable[(DynamoDB: Leaderboard<br/>PK: LEADERBOARD<br/>SK: user_id<br/>GSI1SK: score#timestamp#user_id)]
    end
    
    subgraph "SSE Service"
        SSEService[SSE Service Pods<br/>Consumer Group]
    end
    
    Browser -->|POST /actions/:id/complete<br/>GET /events/leaderboard| LB
    
    LB --> APIController
    APIController --> JWTMiddleware
    JWTMiddleware --> ActionService
    ActionService --> MySQLRepo
    MySQLRepo --> MySQLMaster
    
    MySQLMaster --> MySQLBinlog
    MySQLBinlog --> Debezium
    Debezium --> KafkaConnect
    KafkaConnect --> Topic1
    
    Topic1 --> StreamApp1
    StreamApp1 <--> StateStore1
    StreamApp1 --> Topic2
    
    Topic2 --> StreamApp2
    StreamApp2 <--> StateStore2
    StreamApp2 --> Topic3
    
    Topic3 --> KafkaConsumer1
    KafkaConsumer1 --> DDBWriter
    DDBWriter --> DDBTable
    KafkaConsumer1 --> KafkaProducer1
    KafkaProducer1 --> Topic4
    
    Topic4 --> SSEService
    SSEService --> Browser
    
    style Browser fill:#e1f5ff,stroke:#333,stroke-width:2px
    style LB fill:#fff4e1,stroke:#333,stroke-width:2px
    style APIController fill:#fff4e1,stroke:#333,stroke-width:2px
    style MySQLMaster fill:#ffe1e1,stroke:#333,stroke-width:2px
    style Debezium fill:#e1e1ff,stroke:#333,stroke-width:2px
    style Topic1 fill:#fff4e1,stroke:#333,stroke-width:2px
    style StreamApp1 fill:#e1ffe1,stroke:#333,stroke-width:2px
    style StateStore1 fill:#ffe1f0,stroke:#333,stroke-width:2px
    style Topic2 fill:#fff4e1,stroke:#333,stroke-width:2px
    style StreamApp2 fill:#e1ffe1,stroke:#333,stroke-width:2px
    style StateStore2 fill:#ffe1f0,stroke:#333,stroke-width:2px
    style Topic3 fill:#fff4e1,stroke:#333,stroke-width:2px
    style DDBWriter fill:#ffe1f0,stroke:#333,stroke-width:2px
    style DDBTable fill:#ffe1e1,stroke:#333,stroke-width:2px
    style Topic4 fill:#e1ffe1,stroke:#333,stroke-width:2px
    style SSEService fill:#f0e1ff,stroke:#333,stroke-width:2px
```

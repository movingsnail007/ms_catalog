package main

import (
	"log"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// Models

// Location represents a physical warehouse location.
type Location struct {
	ID   uint   `gorm:"primaryKey" json:"id"`
	Name string `json:"name"`
}

// Inventory represents product stock at a specific warehouse location.
type Inventory struct {
	ID         uint     `gorm:"primaryKey" json:"id"`
	ProductID  string   `json:"product_id" gorm:"uniqueIndex:idx_prod_loc"`
	LocationID uint     `json:"location_id" gorm:"uniqueIndex:idx_prod_loc"`
	Location   Location `json:"location" gorm:"foreignKey:LocationID"`
	Quantity   int      `json:"quantity"`
}

var db *gorm.DB

func initDB() {
	var err error
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		dsn = "sqlite://warehouse.db" // Default to local sqlite for dev/testing
	}

	if strings.HasPrefix(dsn, "sqlite://") {
		dbPath := strings.TrimPrefix(dsn, "sqlite://")
		db, err = gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	} else {
		// Assume postgres
		db, err = gorm.Open(postgres.Open(dsn), &gorm.Config{})
	}

	if err != nil {
		log.Fatalf("failed to connect database: %v", err)
	}

	// Auto Migrate the schemas
	err = db.AutoMigrate(&Location{}, &Inventory{})
	if err != nil {
		log.Fatalf("failed to migrate database: %v", err)
	}
}

func main() {
	initDB()

	r := gin.Default()

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status": "ok",
		})
	})

	// Endpoints

	// Locations
	r.POST("/locations", func(c *gin.Context) {
		var loc Location
		if err := c.ShouldBindJSON(&loc); err != nil {
			c.JSON(400, gin.H{"error": err.Error()})
			return
		}
		if err := db.Create(&loc).Error; err != nil {
			c.JSON(500, gin.H{"error": "Failed to create location"})
			return
		}
		c.JSON(201, loc)
	})

	r.GET("/locations", func(c *gin.Context) {
		var locations []Location
		if err := db.Find(&locations).Error; err != nil {
			c.JSON(500, gin.H{"error": "Failed to fetch locations"})
			return
		}
		c.JSON(200, locations)
	})

	// Inventory
	// Add or update inventory for a specific product and location
	r.POST("/inventory", func(c *gin.Context) {
		var req struct {
			ProductID  string `json:"product_id" binding:"required"`
			LocationID uint   `json:"location_id" binding:"required"`
			Quantity   int    `json:"quantity" binding:"required"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(400, gin.H{"error": err.Error()})
			return
		}

		// Verify location exists
		var loc Location
		if err := db.First(&loc, req.LocationID).Error; err != nil {
			c.JSON(404, gin.H{"error": "Location not found"})
			return
		}

		var inv Inventory
		err := db.Where("product_id = ? AND location_id = ?", req.ProductID, req.LocationID).First(&inv).Error

		if err == gorm.ErrRecordNotFound {
			// Create new inventory record
			inv = Inventory{
				ProductID:  req.ProductID,
				LocationID: req.LocationID,
				Quantity:   req.Quantity,
			}
			if err := db.Create(&inv).Error; err != nil {
				c.JSON(500, gin.H{"error": "Failed to create inventory"})
				return
			}
		} else if err != nil {
			c.JSON(500, gin.H{"error": "Database error"})
			return
		} else {
			// Update existing inventory record
			// Note: The requirement didn't specify whether this sets or adds. We'll add the quantity.
			// Let's assume POST adds to inventory, meaning it updates by adding the incoming quantity
			inv.Quantity += req.Quantity
			if err := db.Save(&inv).Error; err != nil {
				c.JSON(500, gin.H{"error": "Failed to update inventory"})
				return
			}
		}

		c.JSON(200, inv)
	})

	// Fetch consolidated product quantity and location breakdown
	r.GET("/inventory/:product_id", func(c *gin.Context) {
		productID := c.Param("product_id")

		var inventories []Inventory
		if err := db.Preload("Location").Where("product_id = ?", productID).Find(&inventories).Error; err != nil {
			c.JSON(500, gin.H{"error": "Failed to fetch inventory"})
			return
		}

		totalQuantity := 0
		breakdown := make([]gin.H, 0)

		for _, inv := range inventories {
			totalQuantity += inv.Quantity
			breakdown = append(breakdown, gin.H{
				"location_id":   inv.LocationID,
				"location_name": inv.Location.Name,
				"quantity":      inv.Quantity,
			})
		}

		c.JSON(200, gin.H{
			"product_id":     productID,
			"total_quantity": totalQuantity,
			"locations":      breakdown,
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8001"
	}
	r.Run(":" + port)
}

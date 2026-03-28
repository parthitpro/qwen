from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import Product, VendorProfile, User, UserRole
from app.schemas.user import ProductCreate, ProductResponse, ProductUpdate

router = APIRouter()

def get_current_vendor_user(token: str, db: Session):
    """Dependency to get current vendor user from token"""
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )
    
    user_id = payload.get("user_id")
    role = payload.get("role")
    
    if role != UserRole.VENDOR.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only vendors can access this endpoint"
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    vendor_profile = db.query(VendorProfile).filter(VendorProfile.user_id == user_id).first()
    if not vendor_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vendor profile not found"
        )
    
    return user, vendor_profile

@router.post("/", response_model=ProductResponse)
async def create_product(
    product_data: ProductCreate,
    token: str,
    db: Session = Depends(get_db),
):
    user, vendor_profile = get_current_vendor_user(token, db)
    
    # Check if SKU already exists
    existing_product = db.query(Product).filter(Product.sku == product_data.sku).first()
    if existing_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="SKU already exists"
        )
    
    # Create product
    new_product = Product(
        vendor_id=vendor_profile.id,
        sku=product_data.sku,
        name=product_data.name,
        description=product_data.description,
        price=product_data.price,
        stock=product_data.stock,
    )
    
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    
    return new_product

@router.get("/", response_model=List[ProductResponse])
async def list_products(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    products = db.query(Product).filter(Product.is_active == True).offset(skip).limit(limit).all()
    return products

@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    return product

@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    product_data: ProductUpdate,
    token: str,
    db: Session = Depends(get_db),
):
    user, vendor_profile = get_current_vendor_user(token, db)
    
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Ensure vendor can only edit their own products
    if product.vendor_id != vendor_profile.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own products"
        )
    
    # Update product fields
    update_data = product_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    
    db.commit()
    db.refresh(product)
    
    return product

@router.delete("/{product_id}")
async def delete_product(
    product_id: int,
    token: str,
    db: Session = Depends(get_db),
):
    user, vendor_profile = get_current_vendor_user(token, db)
    
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Ensure vendor can only delete their own products
    if product.vendor_id != vendor_profile.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own products"
        )
    
    # Soft delete by setting is_active to False
    product.is_active = False
    db.commit()
    
    return {"message": "Product deleted successfully"}

@router.get("/vendor/my-products", response_model=List[ProductResponse])
async def get_my_products(
    token: str,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    user, vendor_profile = get_current_vendor_user(token, db)
    
    products = db.query(Product).filter(
        Product.vendor_id == vendor_profile.id
    ).offset(skip).limit(limit).all()
    
    return products

-- Fix 1: Replace "Farmers can manage their own products" FOR ALL policy with separate policies
-- This prevents farmers from deleting products (only admins can delete)

DROP POLICY IF EXISTS "Farmers can manage their own products" ON public.products;

-- Farmers can view their own products
CREATE POLICY "Farmers can view their products" 
ON public.products 
FOR SELECT 
USING (auth.uid() = farmer_id);

-- Farmers can create their own products
CREATE POLICY "Farmers can create products" 
ON public.products 
FOR INSERT 
WITH CHECK (auth.uid() = farmer_id);

-- Farmers can update their own products
CREATE POLICY "Farmers can update their products" 
ON public.products 
FOR UPDATE 
USING (auth.uid() = farmer_id);

-- Only admins can delete products
CREATE POLICY "Admins can delete products" 
ON public.products 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'));

-- Fix 2: Add database constraints for input validation
ALTER TABLE public.products ADD CONSTRAINT price_positive CHECK (price > 0);
ALTER TABLE public.products ADD CONSTRAINT quantity_non_negative CHECK (quantity_available >= 0);
ALTER TABLE public.products ADD CONSTRAINT name_length CHECK (length(name) <= 200);
ALTER TABLE public.products ADD CONSTRAINT description_length CHECK (length(description) <= 2000);
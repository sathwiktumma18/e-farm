-- Add approval status to profiles for farmers
ALTER TABLE public.profiles 
ADD COLUMN is_approved boolean DEFAULT false;

-- Add approval status to products
ALTER TABLE public.products 
ADD COLUMN is_approved boolean DEFAULT false;

-- Update RLS policy to only show approved products to buyers
DROP POLICY IF EXISTS "Anyone can view active products" ON public.products;

CREATE POLICY "Anyone can view approved active products"
ON public.products
FOR SELECT
USING (is_active = true AND is_approved = true);

-- Admins can view all products
CREATE POLICY "Admins can view all products"
ON public.products
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can update any product (for approval)
CREATE POLICY "Admins can update any product"
ON public.products
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can update any profile (for farmer approval)
CREATE POLICY "Admins can update any profile"
ON public.profiles
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can view all user roles
CREATE POLICY "Admins can view all user roles"
ON public.user_roles
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can view all orders
CREATE POLICY "Admins can view all orders"
ON public.orders
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));
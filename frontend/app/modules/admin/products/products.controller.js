angular.module('autoparts')
  .controller('AdminProductsController', ['$scope', '$http', '$timeout', 'ApiService',
    function($scope, $http, $timeout, ApiService) {

      // ── List state ────────────────────────────────────────────────────────
      $scope.products    = [];
      $scope.total       = 0;
      $scope.totalPages  = 0;
      $scope.page        = 1;
      $scope.pageSize    = 20;
      $scope.search      = '';
      $scope.loading     = false;

      // ── Modal state ───────────────────────────────────────────────────────
      $scope.showForm    = false;
      $scope.editId      = null;
      $scope.form        = {};
      $scope.formError   = null;
      $scope.formTab     = 'basic';

      // ── Reference data ────────────────────────────────────────────────────
      $scope.categories  = [];
      $scope.brands      = [];
      $scope.carBrands      = [];
      $scope.allModels      = [];
      $scope.modelsLoading  = false;

      // ── Compat / images ───────────────────────────────────────────────────
      $scope.compatRows      = [];
      $scope.showCompatDrop  = false;
      // step selector state
      $scope.csel            = { brand: null, model: null, mod: null };
      $scope.cselSearch      = { brand: '', model: '' };
      $scope.cselModels      = [];
      $scope.cselMods        = [];
      $scope.cselLoadingModels = false;
      $scope.cselLoadingMods   = false;
      $scope.compatDrop      = null;
      $scope.imageRows     = [];
      $scope.newImageUrl   = '';

      // ── Load reference data ───────────────────────────────────────────────
      ApiService.get('/admin/categories').then(function(r) { $scope.categories = r.data || []; });
      ApiService.get('/admin/brands').then(function(r)     { $scope.brands     = r.data || []; });

      $scope.modelsLoading = true;
      $http.get('/api/v1/car-brands').then(function(r) {
        $scope.carBrands = r.data || [];
        $scope.modelsLoading = false;
      });

      // ── Products list ─────────────────────────────────────────────────────
      $scope.load = function() {
        $scope.loading = true;
        ApiService.get('/admin/products', {
          page: $scope.page, page_size: $scope.pageSize, search: $scope.search || undefined
        }).then(function(r) {
          $scope.products   = r.data.items || [];
          $scope.total      = r.data.total      || 0;
          $scope.totalPages = r.data.total_pages || 0;
          $scope.loading    = false;
        }).catch(function() { $scope.loading = false; });
      };

      $scope.changePage = function(p) {
        if (p < 1 || p > $scope.totalPages) return;
        $scope.page = p;
        $scope.load();
      };

      $scope.getPages = function() {
        var pages = [];
        var s = Math.max(1, $scope.page - 2);
        var e = Math.min($scope.totalPages, $scope.page + 2);
        for (var i = s; i <= e; i++) pages.push(i);
        return pages;
      };

      // ── Open create form ──────────────────────────────────────────────────
      $scope.openCreate = function() {
        $scope.editId      = null;
        $scope.formError   = null;
        $scope.formTab     = 'basic';
        $scope.compatRows  = [];
        $scope.imageRows   = [];
        $scope.csel        = { brand: null, model: null, mod: null };
        $scope.cselSearch  = { brand: '', model: '' };
        $scope.cselModels  = [];
        $scope.cselMods    = [];
        $scope.compatDrop  = null;
        $scope.form = {
          is_active:      true,
          stock_quantity: 0,
          currency:       'KZT',
          price:          0,
        };
        $scope.showForm = true;
        // Prevent body scroll
        document.body.style.overflow = 'hidden';
      };

      // ── Open edit form ────────────────────────────────────────────────────
      $scope.openEdit = function(product) {
        $scope.editId    = product.id;
        $scope.formError = null;
        $scope.formTab   = 'basic';
        $scope.form = {
          name:              product.name              || '',
          sku:               product.sku               || '',
          article_number:    product.article_number    || '',
          vin_code:          product.vin_code          || '',
          short_description: product.short_description || '',
          full_description:  product.full_description  || '',
          price:             parseFloat(product.price) || 0,
          stock_quantity:    product.stock_quantity    || 0,
          brand_id:          product.brand    ? product.brand.id    : null,
          category_id:       product.category ? product.category.id : null,
          is_active:         product.is_active !== false,
          currency:          product.currency || 'KZT',
        };

        $scope.compatRows = [];
        $scope.imageRows  = (product.images || []).slice();

        $scope.showForm = true;
        document.body.style.overflow = 'hidden';

        // Load compatibilities
        $http.get('/api/v1/admin/products/' + product.id + '/compatibility')
          .then(function(r) { $scope.compatRows = r.data || []; });
      };

      // ── Close form ────────────────────────────────────────────────────────
      $scope.closeForm = function() {
        $scope.showForm = false;
        $scope.editId   = null;
        $scope.form     = {};
        $scope.compatRows = [];
        $scope.imageRows  = [];
        document.body.style.overflow = '';
      };

      // ── Save ──────────────────────────────────────────────────────────────
      $scope.save = function() {
        $scope.formError = null;
        if (!$scope.form.name || !$scope.form.sku || !$scope.form.price) {
          $scope.formError = 'Заполните обязательные поля: Название, SKU, Цена';
          return;
        }

        var req = $scope.editId
          ? ApiService.put('/admin/products/' + $scope.editId, $scope.form)
          : ApiService.post('/admin/products', $scope.form);

        req.then(function(r) {
          var pid = r.data.id || $scope.editId;
          $scope.editId  = pid;
          $scope.formTab = 'compat';
          $scope.load();
        }).catch(function(e) {
          $scope.formError = (e.data && (e.data.detail || JSON.stringify(e.data))) || 'Ошибка сохранения';
        });
      };

      // ── Delete ────────────────────────────────────────────────────────────
      $scope.deleteProduct = function(p) {
        if (!confirm('Удалить товар "' + p.name + '"?')) return;
        ApiService.delete('/admin/products/' + p.id).then(function() {
          $scope.load();
        });
      };

      // ── Compatibility ─────────────────────────────────────────────────────
      // ── Step selector ─────────────────────────────────────────────────────
      $scope.toggleCompatDrop = function(name) {
        $scope.compatDrop = ($scope.compatDrop === name) ? null : name;
      };

      $scope.selectCompatBrand = function(cb) {
        $scope.csel.brand  = cb;
        $scope.csel.model  = null;
        $scope.csel.mod    = null;
        $scope.cselModels  = [];
        $scope.cselMods    = [];
        $scope.cselSearch.model = '';
        $scope.compatDrop  = null;
        $scope.cselLoadingModels = true;
        $http.get('/api/v1/car-models', { params: { car_brand_id: cb.id } })
          .then(function(r) {
            $scope.cselModels = r.data || [];
            $scope.cselLoadingModels = false;
            $scope.compatDrop = 'model';
          });
      };

      $scope.selectCompatModel = function(m) {
        $scope.csel.model = m;
        $scope.csel.mod   = null;
        $scope.cselMods   = [];
        $scope.compatDrop = null;
        $scope.cselLoadingMods = true;
        $http.get('/api/v1/car-models/' + m.id + '/modifications')
          .then(function(r) {
            $scope.cselMods = r.data || [];
            $scope.cselLoadingMods = false;
            if ($scope.cselMods.length > 0) {
              $scope.compatDrop = 'mod';
            }
          });
      };

      $scope.addCompatFromSel = function() {
        if (!$scope.csel.model) return;
        var m = $scope.csel.model;
        if ($scope.isModelAdded(m.id)) return;

        var newRow = {
          car_model_id:   m.id,
          car_model_name: m.name,
          car_brand_name: $scope.csel.brand.name,
          year_from:      m.year_from,
          year_to:        m.year_to,
        };

        if ($scope.editId) {
          ApiService.post('/admin/products/' + $scope.editId + '/compatibility', {
            car_model_id: m.id,
            year_from:    m.year_from,
            year_to:      m.year_to,
          }).then(function(r) {
            newRow.id = r.data.id || Date.now();
            $scope.compatRows.push(newRow);
          }).catch(function() {
            $scope.compatRows.push(newRow);
          });
        } else {
          $scope.compatRows.push(newRow);
        }

        // Reset selector
        $scope.csel       = { brand: null, model: null, mod: null };
        $scope.cselSearch = { brand: '', model: '' };
        $scope.cselModels = [];
        $scope.cselMods   = [];
        $scope.compatDrop = null;
      };

      $scope.updateCompatSearch = function() {};
      $scope.filteredModels = function() { return []; };


      $scope.isModelAdded = function(modelId) {
        return $scope.compatRows.some(function(r) { return r.car_model_id === modelId; });
      };

      $scope.addCompat = function(model) {
        if ($scope.isModelAdded(model.id)) return;

        var newRow = {
          car_model_id:   model.id,
          car_model_name: model.name,
          car_brand_name: model.brand_name,
          year_from:      model.year_from,
          year_to:        model.year_to,
        };

        if ($scope.editId) {
          ApiService.post('/admin/products/' + $scope.editId + '/compatibility', {
            car_model_id: model.id,
            year_from:    model.year_from,
            year_to:      model.year_to,
          }).then(function(r) {
            newRow.id = r.data.id || Date.now();
            $scope.compatRows.push(newRow);
          }).catch(function() {
            $scope.compatRows.push(newRow);
          });
        } else {
          $scope.compatRows.push(newRow);
        }

        $scope.compatSearch   = '';
        $scope.showCompatDrop = false;
      };

      $scope.removeCompat = function(row) {
        if ($scope.editId && row.id) {
          $http.delete('/api/v1/admin/products/' + $scope.editId + '/compatibility/' + row.id)
            .then(function() {
              $scope.compatRows = $scope.compatRows.filter(function(r) { return r !== row; });
            });
        } else {
          $scope.compatRows = $scope.compatRows.filter(function(r) { return r !== row; });
        }
      };

      $scope.getCompatBrands = function() {
        var brands = {};
        $scope.compatRows.forEach(function(r) {
          if (r.car_brand_name) brands[r.car_brand_name] = true;
        });
        return Object.keys(brands).sort();
      };

      $scope.getCompatByBrand = function(brand) {
        return $scope.compatRows.filter(function(r) { return r.car_brand_name === brand; });
      };

      // ── Images ────────────────────────────────────────────────────────────
      $scope.addImage = function() {
        if (!$scope.newImageUrl) return;
        var isPrimary = $scope.imageRows.length === 0;

        if ($scope.editId) {
          $http.post('/api/v1/admin/products/' + $scope.editId + '/images?url=' +
            encodeURIComponent($scope.newImageUrl) + '&is_primary=' + isPrimary)
            .then(function(r) {
              $scope.imageRows.push(r.data || { url: $scope.newImageUrl, is_primary: isPrimary });
              $scope.newImageUrl = '';
            }).catch(function() {
              $scope.imageRows.push({ url: $scope.newImageUrl, is_primary: isPrimary, id: null });
              $scope.newImageUrl = '';
            });
        } else {
          $scope.imageRows.push({ url: $scope.newImageUrl, is_primary: isPrimary });
          $scope.newImageUrl = '';
        }
      };

      $scope.removeImage = function(img) {
        if ($scope.editId && img.id) {
          $http.delete('/api/v1/admin/products/' + $scope.editId + '/images/' + img.id)
            .then(function() {
              $scope.imageRows = $scope.imageRows.filter(function(i) { return i !== img; });
            });
        } else {
          $scope.imageRows = $scope.imageRows.filter(function(i) { return i !== img; });
        }
      };

      $scope.getImage = function(p) {
        if (p.images && p.images.length > 0) {
          var pr = p.images.find(function(i) { return i.is_primary; });
          return (pr || p.images[0]).url;
        }
        return 'https://placehold.co/60x60/f5f5f5/999?text=?';
      };

      // ── Init ──────────────────────────────────────────────────────────────
      $scope.load();
    }
  ]);

// Stub for old routes - redirects to products list
angular.module('autoparts')
  .controller('AdminProductFormController', ['$scope', '$state',
    function($scope, $state) {
      $state.go('admin.products');
    }
  ]);

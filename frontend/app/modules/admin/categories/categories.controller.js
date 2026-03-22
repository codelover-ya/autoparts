angular.module('autoparts')

  // ── Категории ──────────────────────────────────────────────────────────────
  .controller('AdminCategoriesController', ['$scope', 'ApiService',
    function($scope, ApiService) {
      $scope.categories = [];
      $scope.form = {};
      $scope.editId = null;
      $scope.showForm = false;
      $scope.error = null;

      $scope.load = function() {
        ApiService.get('/admin/categories').then(function(r) { $scope.categories = r.data; });
      };
      $scope.cancelForm = function() { $scope.showForm = false; $scope.form = {}; $scope.editId = null; $scope.error = null; };
      $scope.openCreate = function() { $scope.form = { is_active: true }; $scope.editId = null; $scope.showForm = true; $scope.error = null; };
      $scope.openEdit = function(cat) { $scope.form = angular.copy(cat); $scope.editId = cat.id; $scope.showForm = true; $scope.error = null; };
      $scope.save = function() {
        var p = $scope.editId ? ApiService.put('/admin/categories/' + $scope.editId, $scope.form) : ApiService.post('/admin/categories', $scope.form);
        p.then(function() { $scope.showForm = false; $scope.load(); }).catch(function(e) { $scope.error = (e.data && e.data.detail) || 'Ошибка.'; });
      };
      $scope.delete = function(cat) {
        if (!confirm('Удалить категорию "' + cat.name + '"?')) return;
        ApiService.delete('/admin/categories/' + cat.id).then($scope.load);
      };
      $scope.load();
    }
  ])

  // ── Бренды запчастей ────────────────────────────────────────────────────────
  .controller('AdminBrandsController', ['$scope', 'ApiService',
    function($scope, ApiService) {
      $scope.brands = [];
      $scope.form = {};
      $scope.editId = null;
      $scope.showForm = false;
      $scope.error = null;

      $scope.load = function() { ApiService.get('/admin/brands').then(function(r) { $scope.brands = r.data; }); };
      $scope.openCreate = function() { $scope.form = { is_active: true }; $scope.editId = null; $scope.showForm = true; };
      $scope.openEdit = function(b) { $scope.form = angular.copy(b); $scope.editId = b.id; $scope.showForm = true; };
      $scope.save = function() {
        var p = $scope.editId ? ApiService.put('/admin/brands/' + $scope.editId, $scope.form) : ApiService.post('/admin/brands', $scope.form);
        p.then(function() { $scope.showForm = false; $scope.load(); }).catch(function(e) { $scope.error = (e.data && e.data.detail) || 'Ошибка.'; });
      };
      $scope.delete = function(b) {
        if (!confirm('Удалить бренд "' + b.name + '"?')) return;
        ApiService.delete('/admin/brands/' + b.id).then($scope.load);
      };
      $scope.load();
    }
  ])

  // ── Марки / Модели / Модификации ────────────────────────────────────────────
  .controller('AdminCarsController', ['$scope', '$http', 'ApiService',
    function($scope, $http, ApiService) {
      // ── Состояние ──────────────────────────────────────────────────────────
      $scope.carBrands = [];
      $scope.carModels = [];
      $scope.modifications = [];
      $scope.selectedBrand = null;
      $scope.selectedModel = null;
      $scope.modelCounts = {};
      $scope.modCounts = {};
      $scope.loadingModels = false;
      $scope.loadingMods = false;

      // Формы
      $scope.showBrandForm = false;
      $scope.showModelForm = false;
      $scope.showModForm = false;
      $scope.brandForm = {};
      $scope.modelForm = {};
      $scope.modForm = {};
      $scope.editBrandId = null;
      $scope.editModelId = null;
      $scope.editModId = null;

      // ── Марки ──────────────────────────────────────────────────────────────
      $scope.loadBrands = function() {
        $http.get('/api/v1/car-brands').then(function(r) {
          $scope.carBrands = r.data || [];
          $scope.carBrands.forEach(function(cb) {
            $http.get('/api/v1/car-models', { params: { car_brand_id: cb.id } }).then(function(r2) {
              $scope.modelCounts[cb.id] = r2.data.length;
            });
          });
        });
      };

      $scope.openBrandForm = function() { $scope.brandForm = {}; $scope.editBrandId = null; $scope.showBrandForm = true; };
      $scope.cancelBrandForm = function() { $scope.showBrandForm = false; $scope.brandForm = {}; $scope.editBrandId = null; };
      $scope.editBrand = function(cb) { $scope.brandForm = { name: cb.name, logo_url: cb.logo_url }; $scope.editBrandId = cb.id; $scope.showBrandForm = true; };

      $scope.saveBrand = function() {
        if (!$scope.brandForm.name) return;
        var p = $scope.editBrandId
          ? ApiService.put('/admin/car-brands/' + $scope.editBrandId, $scope.brandForm)
          : ApiService.post('/admin/car-brands', $scope.brandForm);
        p.then(function() { $scope.cancelBrandForm(); $scope.loadBrands(); });
      };

      $scope.deleteBrand = function(cb) {
        if (!confirm('Удалить марку "' + cb.name + '" со всеми моделями и модификациями?')) return;
        ApiService.delete('/admin/car-brands/' + cb.id).then(function() {
          if ($scope.selectedBrand && $scope.selectedBrand.id === cb.id) {
            $scope.selectedBrand = null; $scope.carModels = []; $scope.modifications = []; $scope.selectedModel = null;
          }
          $scope.loadBrands();
        });
      };

      $scope.selectBrand = function(cb) {
        $scope.selectedBrand = cb;
        $scope.selectedModel = null;
        $scope.modifications = [];
        $scope.cancelModelForm();
        $scope.cancelModForm();
        $scope.loadModels(cb.id);
      };

      // ── Модели ─────────────────────────────────────────────────────────────
      $scope.loadModels = function(brandId) {
        $scope.loadingModels = true;
        $http.get('/api/v1/car-models', { params: { car_brand_id: brandId } }).then(function(r) {
          $scope.carModels = r.data || [];
          $scope.loadingModels = false;
          $scope.carModels.forEach(function(m) {
            $http.get('/api/v1/admin/car-models/' + m.id + '/modifications').then(function(r2) {
              $scope.modCounts[m.id] = r2.data.length;
            });
          });
        }).catch(function() { $scope.loadingModels = false; });
      };

      $scope.openModelForm = function() { $scope.modelForm = {}; $scope.editModelId = null; $scope.showModelForm = true; };
      $scope.cancelModelForm = function() { $scope.showModelForm = false; $scope.modelForm = {}; $scope.editModelId = null; };
      $scope.editModel = function(m) { $scope.modelForm = { name: m.name, year_from: m.year_from, year_to: m.year_to, logo_url: m.logo_url }; $scope.editModelId = m.id; $scope.showModelForm = true; };

      $scope.saveModel = function() {
        if (!$scope.modelForm.name || !$scope.selectedBrand) return;
        $scope.modelForm.car_brand_id = $scope.selectedBrand.id;
        var p = $scope.editModelId
          ? ApiService.put('/admin/car-models/' + $scope.editModelId, $scope.modelForm)
          : ApiService.post('/admin/car-models', $scope.modelForm);
        p.then(function() {
          $scope.cancelModelForm();
          $scope.loadModels($scope.selectedBrand.id);
          $scope.modelCounts[$scope.selectedBrand.id] = ($scope.modelCounts[$scope.selectedBrand.id] || 0) + 1;
        });
      };

      $scope.deleteModel = function(m) {
        if (!confirm('Удалить модель "' + m.name + '" со всеми модификациями?')) return;
        ApiService.delete('/admin/car-models/' + m.id).then(function() {
          if ($scope.selectedModel && $scope.selectedModel.id === m.id) {
            $scope.selectedModel = null; $scope.modifications = [];
          }
          $scope.loadModels($scope.selectedBrand.id);
        });
      };

      $scope.selectModel = function(m) {
        $scope.selectedModel = m;
        $scope.cancelModForm();
        $scope.loadMods(m.id);
      };

      // ── Модификации ─────────────────────────────────────────────────────────
      $scope.loadMods = function(modelId) {
        $scope.loadingMods = true;
        $http.get('/api/v1/admin/car-models/' + modelId + '/modifications').then(function(r) {
          $scope.modifications = r.data || [];
          $scope.modCounts[modelId] = r.data.length;
          $scope.loadingMods = false;
        }).catch(function() { $scope.loadingMods = false; });
      };

      $scope.openModForm = function() { $scope.modForm = {}; $scope.editModId = null; $scope.showModForm = true; };
      $scope.cancelModForm = function() { $scope.showModForm = false; $scope.modForm = {}; $scope.editModId = null; };

      $scope.editMod = function(mod) {
        $scope.modForm = {
          name: mod.name, year_from: mod.year_from, year_to: mod.year_to,
          fuel_type: mod.fuel_type, power_hp: mod.power_hp,
          engine_code: mod.engine_code, engine_volume_cc: mod.engine_volume_cc,
          body_type: mod.body_type,
        };
        $scope.editModId = mod.id;
        $scope.showModForm = true;
      };

      $scope.saveMod = function() {
        if (!$scope.modForm.name || !$scope.selectedModel) return;
        var modelId = $scope.selectedModel.id;
        var p = $scope.editModId
          ? $http.put('/api/v1/admin/car-models/' + modelId + '/modifications/' + $scope.editModId, $scope.modForm)
          : $http.post('/api/v1/admin/car-models/' + modelId + '/modifications', $scope.modForm);
        p.then(function() { $scope.cancelModForm(); $scope.loadMods(modelId); });
      };

      $scope.deleteMod = function(mod) {
        if (!confirm('Удалить модификацию "' + mod.name + '"?')) return;
        var modelId = $scope.selectedModel.id;
        $http.delete('/api/v1/admin/car-models/' + modelId + '/modifications/' + mod.id).then(function() {
          $scope.loadMods(modelId);
        });
      };


      // ── Year picker для модификаций ───────────────────────────────────────
      var MONTHS = ['01','02','03','04','05','06','07','08','09','10','11','12'];
      var NOW_YEAR = new Date().getFullYear();

      $scope.modYearPicker = { show: false, field: null };
      $scope.yearPickerYears = [];
      for (var _y = NOW_YEAR; _y >= 1990; _y--) $scope.yearPickerYears.push(_y);
      $scope.yearPickerMonths = MONTHS;

      $scope.openModYearPicker = function(field, $event) {
        $event.stopPropagation();
        if ($scope.modYearPicker.show && $scope.modYearPicker.field === field) {
          $scope.modYearPicker.show = false;
        } else {
          $scope.modYearPicker.field = field;
          $scope.modYearPicker.show = true;
          $scope.modYearPicker.selYear  = null;
          $scope.modYearPicker.selMonth = null;
        }
      };

      $scope.pickModYear = function(y) {
        $scope.modYearPicker.selYear = y;
      };

      $scope.pickModMonth = function(m) {
        if (!$scope.modYearPicker.selYear) return;
        var val = $scope.modYearPicker.selYear + '/' + m;
        $scope.modForm[$scope.modYearPicker.field] = val;
        $scope.modYearPicker.show = false;
        $scope.modYearPicker.selYear = null;
        $scope.modYearPicker.selMonth = null;
      };

      $scope.clearModYear = function(field, $event) {
        $event.stopPropagation();
        $scope.modForm[field] = '';
        $scope.modYearPicker.show = false;
      };

      document.addEventListener('click', function() {
        if ($scope.modYearPicker && $scope.modYearPicker.show) {
          $scope.$apply(function() { $scope.modYearPicker.show = false; });
        }
      });


      $scope.loadBrands();
    }
  ]);
